---
name: ateveryone
description: Build, modify or debug TypeScript Discord bots that use ateveryone, @ateveryone/schedule or @ateveryone/saykit. Use for app configuration, class-based handlers, views, middleware, scheduled tasks, command registration and hosting.
---

# @everyone

Use the project's existing `App`, client and host conventions. @everyone routes Discord interactions to classes. The underlying @someone client supplies the interaction, user, channel and message APIs. For client-specific work, consult the `atsomeone` skill if available.

Check the installed types in `node_modules/ateveryone/dist` and `node_modules/atsomeone/dist` before borrowing a discord.js pattern. Keep the framework packages on the same release when changing dependencies.

[Framework docs](https://at.js.org/everyone) · [Documentation index](https://at.js.org/llms.txt) · [Example bots](https://github.com/k0d13/at/tree/main/examples)

## Handler conventions

- Register classes in `commands`, `actions`, `events` and `middlewares`. Instantiate plugins, options, fields and requirements. The client can be an instance or a factory.
- List each button, menu, modal or view in the sender's `actions`, including actions that open other actions. An unregistered component can appear in Discord but won't route to a handler.
- Type `run` with its own class, such as `Command.Interaction<Hug>`, `Command.Options<Hug>` and `Button.State<HugBack>`. Let TypeScript infer option and state declarations. Broad annotations erase field information.
- Use `override` for inherited properties such as `options`, `actions`, `state`, `middlewares`, `style` and `contexts`. Implement abstract fields such as `name`, `description` and `id` directly.
- Keep per-interaction data local to `run`. Commands and actions may be reused. Middleware instances are per interaction.
- Respond once within three seconds. For slow work, defer first and finish with `editReply`. Choose ephemeral visibility on the initial response or deferral.

## HTTP app example

```sh
pnpm add ateveryone atsomeone @atsomeone/http discord-api-types
```

Use ES modules and import Discord enums from `discord-api-types/v10`. This example uses a client factory for Cloudflare Workers. For gateway delivery, use `@atsomeone/gateway` and a shared client.

```ts title="src/hug.ts"
import { Button, Command, UserOption } from 'ateveryone';
import { ComponentType } from 'discord-api-types/v10';

export class Hug extends Command {
  name = 'hug';
  description = 'Hug someone';
  override options = { who: new UserOption({ description: 'Who to hug', required: true }) };
  override actions = [HugBack];

  async run(interaction: Command.Interaction<Hug>, { who }: Command.Options<Hug>) {
    const button = HugBack.with({ from: interaction.user.id });
    await interaction.reply({
      content: `${interaction.user} hugs ${who}`,
      components: [{ type: ComponentType.ActionRow, components: [button] }],
    });
  }
}

export class HugBack extends Button {
  id = 'hug-back';
  label = 'Hug back';
  override state = { from: String };

  async run(interaction: Button.Interaction<HugBack>, { from }: Button.State<HugBack>) {
    await interaction.update({
      content: `<@${from}> and ${interaction.user} hug`,
      components: [],
    });
  }
}
```

```ts title="src/app.ts"
import { Interactions } from '@atsomeone/http/interactions';
import { App } from 'ateveryone';
import { Client, type Plugin } from 'atsomeone';
import { Hug } from './hug.ts';

export const app = new App({
  client: () =>
    new Client({
      token: process.env.DISCORD_TOKEN,
      plugins: [new Interactions({ publicKey: process.env.DISCORD_PUBLIC_KEY })],
    }),
  commands: [Hug],
});

export default {
  fetch: (request: Request, _env: unknown, context: Plugin.RequestContext) =>
    app.handle(request, context),
};
```

`App` also accepts `events`, `middlewares`, `plugins` and `linkedRole`.

## Commands

| Option class        | Value in `run`          |
| ------------------- | ----------------------- |
| `StringOption`      | `string`                |
| `IntegerOption`     | `number` (integer)      |
| `NumberOption`      | `number`                |
| `BooleanOption`     | `boolean`               |
| `UserOption`        | `User`                  |
| `ChannelOption`     | `Channel`               |
| `RoleOption`        | `PartialRole`           |
| `MentionableOption` | `User` or `PartialRole` |
| `AttachmentOption`  | `Attachment`            |

The property key supplies the option name unless `name` overrides it. Options can be `undefined` unless marked `required: true`. Limits use camelCase, including `minValue`, `maxLength` and `channelTypes`. `choices` and `channelTypes` narrow the value's type, so skip casts and `instanceof` checks. For a fallback outside the choices, use `??` in the body rather than a destructuring default.

```ts
class Paint extends Command {
  name = 'paint';
  description = 'Paint something';
  override options = {
    colour: new StringOption({
      description: 'Which colour',
      required: true,
      autocomplete: (_interaction, typed) =>
        colours.filter((name) => name.startsWith(typed)).slice(0, 25),
    }),
    finish: new StringOption({
      description: 'How shiny',
      choices: ['Matte', { name: 'Very shiny', value: 'gloss' }],
    }),
    coats: new IntegerOption({ description: 'How many coats, or 1', minValue: 1, maxValue: 5 }),
  };

  async run(
    interaction: Command.Interaction<Paint>,
    { colour, finish, coats = 1 }: Command.Options<Paint>,
  ) {
    await interaction.reply(`${coats} coats of ${finish ?? 'plain'} ${colour}`);
  }
}
```

- **Autocomplete** — choose either `choices` or `autocomplete` per option. Return up to 25 suggestions. Filter private results in the callback and validate submitted input in `run`. Autocomplete bypasses middleware.
- **Subcommands** — list command classes in `CommandGroup.commands`. Groups support one nested group level.
- **Context menus** — extend `UserCommand` or `MessageCommand`. Names allow spaces. Omit `description`. The second argument to `run` is the target, while `interaction.user` identifies the caller.
- **Visibility** — set `contexts`, `defaultMemberPermissions`, `integrationTypes` and `nsfw` on the top-level command or group.

## Buttons and select menus

`Action.with(state, options?)` creates a component with optional per-instance overrides. The custom ID carries the state across restarts.

- Give each action a unique `id` without a colon. Declare state fields as `String`, `Number`, `Boolean` or a list of allowed values, such as `['cakes', 'breads'] as const`.
- `with` throws if the packed custom ID exceeds 100 characters. For larger data, store a record ID and fetch the data in the handler.
- Treat state as public. Check access on every interaction, for example by comparing a saved owner ID with `interaction.user.id`.
- State is saved by position. To add a field without breaking components already posted, put it last with a `?` at the end of its name, as in `'size?': String`, and give `size` a default in `run`. For any other change to the fields, use a new `id`.

```ts
const button = HugBack.with({ from: user.id }, { label: 'Hug them', style: ButtonStyle.Success });
```

`StringSelect`, `UserSelect`, `RoleSelect`, `ChannelSelect` and `MentionableSelect` receive `run(interaction, values, state)`. Use `minValues` and `maxValues` to constrain selection counts. Type `values` as `StringSelect.Values<Self>` or `ChannelSelect.Values<Self>`, and declare `choices` or `channelTypes` `as const` to narrow it. For choices known only at runtime, set `choices = []` and pass them to `with`. Preselect entries in any menu except `MentionableSelect` with `selected`.

Link buttons have no handler. Send a plain component such as `{ type: ComponentType.Button, style: ButtonStyle.Link, label, url }`.

Use camelCase component objects or `@discordjs/builders`. Import `'ateveryone/builders'` once for typed action rows. Command options and modal fields use framework classes.

## Modals

Register the modal in the opener's `actions`. The handler signature is `run(interaction, fields, state)`. Fields contain the submitted values. State carries the original context.

```ts
class RenameModal extends Modal {
  id = 'rename-modal';
  title = 'Rename tag';
  override state = { tag: String };
  fields = {
    name: new TextField({ label: 'New name', maxLength: 50 }),
    reason: new TextField({ label: 'Why', required: false, style: TextInputStyle.Paragraph }),
  };

  async run(
    interaction: Modal.Interaction<RenameModal>,
    { name, reason }: Modal.Fields<RenameModal>,
    { tag }: Modal.State<RenameModal>,
  ) {
    await interaction.reply(`Renamed ${tag} to ${name}, as ${reason ?? 'they wanted to'}`);
  }
}
```

`showModal` opens a form from a command or component. The second argument to `with` can prefill fields, using `value` for text and `selected` for lists.

```ts
await interaction.showModal(RenameModal.with({ tag }, { fields: { name: { value: tag } } }));
```

- Fields are required by default. Use `required: false` for optional fields.
- `showModal` must be the initial response. Deferring first or opening a second modal from a submission fails.
- Other fields: `StringSelectField`, `UserSelectField`, `RoleSelectField`, `ChannelSelectField`, `MentionableSelectField`, `FileField`, `CheckboxField`, `CheckboxGroupField`, `RadioField`, `ColorField`.

## Views

Use `View` for tabs, filters and pagination. Each `View.with` button carries the next state. Clicking it calls `render` and edits the same message. A restricted view can check the caller in `render` and return nothing after a private denial.

```ts
class Bans extends View {
  id = 'bans';
  override state = { by: String, from: Number };

  async render({ by, from }: View.State<Bans>, interaction: View.Interaction<Bans>) {
    if (interaction.user.id !== by) {
      await interaction.reply({ content: 'Not for you', flags: MessageFlags.Ephemeral });
      return; // Leave the original message unchanged
    }

    const names = await listBans();
    return {
      content: names.slice(from, from + 10).join('\n') || 'Nobody',
      components: [
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          Bans.with({ by, from: from - 10 }, { label: 'Back', disabled: from === 0 }),
          Bans.with(
            { by, from: from + 10 },
            { label: 'Next', disabled: from + 10 >= names.length },
          ),
        ),
      ],
    };
  }
}
```

- Register `Bans` in `actions`. Send the initial state with `await Bans.send(interaction, { by: interaction.user.id, from: 0 })`.
- For a side effect such as unbanning, use a separate `Button` handler, perform the change and call `Bans.update(interaction, state)`. Menus and modals can also refresh the view.
- Omit the second `render` parameter for views that work without an interaction. These support `send(channel, state)`, `send(user, state)` and `update(message, state)`. Pending edits to the same message coalesce on the client.
- With plain component objects, annotate `render` as `View.Rendered` or `Promise<View.Rendered>`.

## Middleware and permissions

Call `next()` to continue. When denying access, respond to the user and return without calling `next()`.

```ts
class OwnerOnly extends Middleware {
  async run(interaction: RepliableInteraction, next: Middleware.Next) {
    if (interaction.user.id === ownerId) return next();
    await interaction.reply({ content: 'Not for you', flags: MessageFlags.Ephemeral });
  }
}
```

Command middleware runs in app, group and command order. An action runs only app middleware and its own checks. Apply restrictions to the action separately.

Extend `UserPermissions` for caller checks, `BotPermissions` for bot checks and `Purchases` for product access. Override `denied` to reply, as it throws by default. A successful `UserPermissions` check narrows `guild` and `member`. Without one, use `contexts = [InteractionContextType.Guild] as const` on a command, or the `GuildOnly` middleware on an action.

```ts
class ModeratorsOnly extends UserPermissions {
  permissions = PermissionFlagsBits.BanMembers;

  override async denied(interaction: RepliableInteraction) {
    await interaction.reply({
      content: `You need ${this.missing}`,
      flags: MessageFlags.Ephemeral,
    });
  }
}

class Ban extends Command {
  name = 'ban';
  description = 'Ban someone';
  override options = { who: new UserOption({ description: 'Who to ban', required: true }) };
  // Server admins can change visibility. Middleware enforces access
  override defaultMemberPermissions = PermissionFlagsBits.BanMembers;
  override contexts = [InteractionContextType.Guild];
  override middlewares = [ModeratorsOnly];

  async run(interaction: Command.Interaction<Ban>, { who }: Command.Options<Ban>) {
    await interaction.guild.bans.create(who, {}, `By ${interaction.user.username}`);
    await interaction.reply(`Banned ${who}`);
  }
}
```

Permission flags alone don't establish role hierarchy. For moderation, check the bot's permissions and compare both the moderator and the bot with the target using `outranks`. See the [moderation example](https://github.com/k0d13/at/tree/main/examples/moderation).

[Cooldown middleware](https://at.js.org/everyone/cooldowns.mdx) belongs after permission checks so denials don't consume the cooldown.

## Events

Match the event's type parameter to a plugin on the client. HTTP handles commands and buttons. Live message and member events need the gateway or a relay. `GuildMemberAdd` requires the `GuildMembers` intent.

```ts
class Welcome extends Event<Gateway> {
  readonly name = Gateway.Events.GuildMemberAdd; // Preserves the event argument types

  async run(...[member]: Event.Args<Welcome>) {
    await member.user.send(`Welcome to ${member.guild}`);
  }
}
```

Events and tasks use `this.client` and register their own `actions`. Commands and actions use `interaction.client`.

## Scheduled tasks

Import `Task`, `Schedule` and `SqlStore` from `@ateveryone/schedule`. Register the task classes before calling `at`. Only access a task's `this.client` inside `run`.

```ts
class DailyQuestion extends Task {
  id = 'daily-question';
  override schedule = '0 9 * * *'; // Daily at 09:00 UTC

  async run() {
    const channel = await this.client.channels.fetch(channelId);
    if (channel instanceof TextChannel) await channel.send('What are you reading?');
  }
}

class Remind extends Task {
  id = 'remind';
  override state = { user: String, text: String };

  async run({ user, text }: Task.State<Remind>) {
    await (await this.client.users.fetch(user)).send(text);
  }
}

const app = new App({
  client,
  commands: [RemindMe],
  plugins: [new Schedule({ tasks: [DailyQuestion, Remind], store })],
});
```

Cron schedules use five fields in UTC and cannot declare state. For reminders and temporary bans, `at` stores the date and state. An optional ID identifies a pending run within the task. Reusing it reschedules the run.

```ts
const id = `tea-${interaction.user.id}`;
await Remind.at(when, { user: interaction.user.id, text }, { id });

// In the cancellation handler
await Remind.cancel(id);
```

- Long-running hosts need `await app.connect()`, even for HTTP bots. Serverless hosts need a persistent `store` and a timer calling `app.tick(context)` every minute.
- Without a store, connected apps lose pending runs on restart. `SqlStore` accepts a PostgreSQL tagged template or an adapter for SQLite or D1. See [storage examples](https://at.js.org/everyone/tasks.mdx).
- Failures in commands, actions, events and tasks emit `Client.Events.Error`. Handle it with `client.on` or an `Event` class. Without a listener they are thrown. The app's own errors, such as `DuplicateCommandError`, extend `EveryoneError`.
- If `run` throws, a one-time task retries from the beginning up to four times. Guard against duplicate effects. Handle permanent failures and return normally. Cron tasks wait for the next scheduled run.

## Command registration

```sh
pnpm ateveryone deploy src/app.ts --dry-run       # + added, ~ changed, - removed
pnpm ateveryone deploy src/app.ts --guild 1234    # Test server only
pnpm ateveryone deploy src/app.ts                 # Global registration
```

`deploy` replaces the command list in the selected scope. Preview changes with `--dry-run`. Confirm the intended scope before changing a live bot's registrations. Global and server registrations are separate. Re-register after changes to command definitions, including names, descriptions and options. Handler-only edits need a code deployment.

The CLI imports the file, reads the named `app` export and loads `.env`. Keep startup calls out of the imported module. Node 22.18+ can load directly executable TypeScript with `.ts` imports. For transformed code, including SayKit, pass the compiled entry point.

## Hosting

Keep the host entry point separate from the app definition when using the CLI. Route HTTP through `app.handle` and start persistent plugins with `app.connect()`.

| Where              | How                                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Cloudflare Workers | `export default { fetch: (request, env, context) => app.handle(request, context) }`, with the `nodejs_compat` flag for `process.env` |
| Bun, Deno          | `export default { fetch: (request) => app.handle(request) }`                                                                         |
| Vercel             | `app.handle(request, { waitUntil })`                                                                                                 |
| Node, over HTTP    | `createServer(toNodeHandler(app))`, from `ateveryone/node`                                                                           |
| AWS Lambda         | `export const handler = toLambdaHandler(app)`, from `ateveryone/lambda`                                                              |
| Gateway            | `await app.connect()`                                                                                                                |

- On Workers, provide a client factory to isolate queued API calls by request. Store durable state outside the Worker.
- HTTP interactions require a live **Interactions Endpoint URL** in the developer portal. `wrangler dev --tunnel --env-file .env` provides a temporary public URL.
- Workers can trigger `app.tick(context)` from `scheduled` with `"crons": ["* * * * *"]`.

A gateway process shares one client. `app.register()` is optional when registration runs separately.

```ts
const client = new Client({
  token: process.env.DISCORD_TOKEN,
  plugins: [
    new Gateway({
      token: process.env.DISCORD_TOKEN,
      intents: GatewayIntentBits.Guilds | GatewayIntentBits.GuildMembers,
    }),
  ],
});
client.on(Client.Events.Error, console.error); // Handle listener errors

const app = new App({ client, commands: [Ban], events: [Welcome] });
// Register separately or call app.register() at startup
await app.connect();
```

## discord.js equivalents

| discord.js pattern                         | @everyone equivalent                                                                                 |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `new SlashCommandBuilder()`                | A `Command` class                                                                                    |
| `client.on('interactionCreate', ...)`      | The app routes interactions to registered classes                                                    |
| `interaction.options.getUser('who')`       | `options.who` in `run(interaction, options)`                                                         |
| Collectors or `awaitModalSubmit`           | A `Button`, select or `Modal` class, with `state`                                                    |
| `customId: 'hug:' + id`, then splitting it | `state` and `with`                                                                                   |
| `ephemeral: true`                          | `flags: MessageFlags.Ephemeral`                                                                      |
| `client.login(token)`                      | `app.connect()` for gateway delivery, `app.handle` for HTTP                                          |
| `guild.members.cache.get(id)`              | `await guild.members.fetch(id)` (caching is opt-in)                                                  |
| `client.ws.ping` in a ping command         | `reply.createdAt` minus `interaction.createdAt`, or `interaction.client.gateway.ping` with a gateway |
| A script that calls `rest.put(Routes...)`  | `ateveryone deploy`                                                                                  |

## Troubleshooting

| Symptom                                       | What to check                                                              |
| --------------------------------------------- | -------------------------------------------------------------------------- |
| Missing command or outdated options           | Check the registered definition, application and server scope              |
| Commands appear twice                         | Check for both global and server registrations                             |
| `run` options are all `any` or `undefined`    | `options` has a type annotation, or `run` is not typed with its own class  |
| Discord refuses the Interactions Endpoint URL | The bot is not running, or `DISCORD_PUBLIC_KEY` is wrong                   |
| `WrongActionStateError`                       | The button was sent before its `state` changed                             |
| Missing gateway event                         | Check the intent in both the client configuration and the developer portal |

## Related guides

[Translations](https://at.js.org/everyone/translations.mdx) · [Linked roles](https://at.js.org/everyone/linked-roles.mdx) · [App plugins](https://at.js.org/everyone/plugins.mdx) · [Hosting and relays](https://at.js.org/everyone/hosting.mdx)
