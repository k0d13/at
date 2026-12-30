---
name: ateveryone
description: Use when building, changing or debugging a Discord bot with @everyone (the `ateveryone`, `@ateveryone/saykit` or `@ateveryone/schedule` packages), or when code extends Command, Button, Modal, Event or Middleware from `ateveryone`, or Task from `@ateveryone/schedule`. Covers the app, commands and options, buttons, select menus and modals with state, views, middlewares, permissions, events, tasks, registering, hosting, and the discord.js habits that do not work here.
---

# @everyone

A Discord bot framework for TypeScript, `ateveryone` on npm. Each command, button, modal and event is a class, and an `App` runs the right one. It runs on a client from @someone, `atsomeone` on npm, which is what interactions, users, channels and messages come from. For those, read the `atsomeone` skill too if it is installed.

This is not discord.js, though the names are often close. Do not guess a method from discord.js: look at the types in `node_modules/ateveryone/dist` and `node_modules/atsomeone/dist`, or the docs.

- Docs: https://at.js.org/everyone, with every page listed in https://at.js.org/llms.txt
- Bots to copy from: https://github.com/k0d13/at/tree/main/examples

It is early, so anything can change between versions. Every `ateveryone`, `atsomeone`, `@ateveryone/*` and `@atsomeone/*` package has to be on the same version.

## The shape of a bot

```sh
pnpm add ateveryone atsomeone @atsomeone/http discord-api-types
```

Use the project's own package manager. It has to be an ES module project. For the gateway, use `@atsomeone/gateway` in place of `@atsomeone/http`. Enums such as `ButtonStyle` and `MessageFlags` come from `discord-api-types/v10`.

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
      env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
      plugins: [new Interactions()],
    }),
  commands: [Hug],
});

export default {
  fetch: (request: Request, _env: unknown, context: Plugin.RequestContext) =>
    app.handle(request, context),
};
```

`App` takes `client`, `commands`, `events`, `middlewares`, `plugins` and `linkedRole`.

## Rules that matter

1. **List classes, not instances.** `commands: [Hug]`, `actions: [HugBack]`, `middlewares: [OwnerOnly]`. Only options, fields, requirements, plugins and the client are made with `new`.
2. **List every button, menu and modal in the `actions` of whatever sends it**, or using it fails. An action that sends another has `actions` too.
3. **Type `run` with the class itself**: `Command.Interaction<Hug>`, `Command.Options<Hug>`, `Button.State<HugBack>`. Do not write those types by hand.
4. **Keep nothing about one use on a command or action.** One instance is shared by everyone. Middlewares are made for each use, so they can have fields.
5. **Write `override`** on what the base class already has, such as `options`, `actions`, `state`, `middlewares`, `style` and `contexts`. `name`, `description`, `id`, `label`, `title` and `fields` do not need it. Do not annotate these with a type, as that loses what `run` is given.
6. **Answer within three seconds, once.** Use `deferReply()` first if it takes longer, then `editReply()`.
7. **Register again when a name, description or option changes.** Changing what `run` does needs nothing.

## Commands

| Option class        | What `run` gets               |
| ------------------- | ----------------------------- |
| `StringOption`      | `string`                      |
| `IntegerOption`     | `number`, a whole one         |
| `NumberOption`      | `number`                      |
| `BooleanOption`     | `boolean`                     |
| `UserOption`        | `User`                        |
| `ChannelOption`     | `Channel`                     |
| `RoleOption`        | `PartialRole`                 |
| `MentionableOption` | `User` or `PartialRole`       |
| `AttachmentOption`  | An attachment, with its `url` |

The key is the option's name, unless it is given a `name`. An option can be undefined unless it is `required: true`. Limits are in camel case: `minValue`, `maxLength`, `channelTypes`.

```ts
class Paint extends Command {
  name = 'paint';
  description = 'Paint something';
  override options = {
    colour: new StringOption({
      description: 'Which colour',
      required: true,
      // Return up to 25. People can still send anything, so check it in run
      autocomplete: (_interaction, typed) => colours.filter((name) => name.startsWith(typed)),
    }),
    // An option has choices or autocomplete, not both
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

Subcommands are ordinary commands in a `CommandGroup`. A group can hold groups, one deep:

```ts
class Tag extends CommandGroup {
  name = 'tag';
  description = 'Manage tags';
  commands = [TagShow, TagCreate];
}
```

Right click commands are a `UserCommand` or `MessageCommand`, with no description. `run` gets the user or message second:

```ts
class AccountAge extends UserCommand {
  name = 'Account age';

  async run(interaction: UserCommand.Interaction<AccountAge>, user: User) {
    await interaction.reply(`${user} joined Discord on ${user.createdAt.toDateString()}`);
  }
}
```

`contexts`, `defaultMemberPermissions`, `integrationTypes` and `nsfw` say who sees a command. Set them on a group, not on what is in it.

## Buttons and select menus

`with(state, options?)` makes one to send. `state` is kept in the custom id, so there is no need for a database, a collector or a map of who pressed what.

- State is `String` or `Number` for each key, with room for about 160 letters or 17 Discord ids. `with` throws if it is too much. For more, store it and keep its id in the state.
- It is not secret. Check that whoever presses is allowed to, such as by comparing `interaction.user.id` with an id in the state.
- Changing the keys of `state` breaks the ones already sent.
- An `id` is unique in the app, and has no `:` in it.

```ts
const button = HugBack.with({ from: user.id }, { label: 'Hug them', style: ButtonStyle.Success });
```

Select menus are `StringSelect`, `UserSelect`, `RoleSelect`, `ChannelSelect` and `MentionableSelect`. `run` gets a list of what was picked, then the state:

```ts
class PickPlayers extends UserSelect {
  id = 'pick-players';
  override maxValues = 5;

  async run(interaction: UserSelect.Interaction<PickPlayers>, players: User[]) {
    await interaction.update({ content: `Playing: ${players.join(', ')}`, components: [] });
  }
}
```

Buttons that are only a link are not actions. Send them as a plain component: `{ type: ComponentType.Button, style: ButtonStyle.Link, label, url }`.

Components are plain objects in camel case. Builders from `@discordjs/builders` work too. `import 'ateveryone/builders'` once lets `ActionRowBuilder.addComponents` take actions directly. Builders cannot be command options or modal fields.

## Modals

A modal is an action, so list it in the `actions` of what opens it. `run` gets the fields, then the state:

```ts
class Rename extends Button {
  id = 'rename';
  label = 'Rename';
  override state = { tag: String };
  override actions = [RenameModal];

  async run(interaction: Button.Interaction<Rename>, { tag }: Button.State<Rename>) {
    await interaction.showModal(RenameModal.with({ tag }, { fields: { name: { value: tag } } }));
  }
}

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

- Fields are required unless `required: false`, the opposite of options.
- `showModal` has to be the first answer, so do not defer before it. A modal cannot open another.
- Other fields: `StringSelectField`, `UserSelectField`, `RoleSelectField`, `ChannelSelectField`, `MentionableSelectField`, `FileField`, `CheckboxField`, `CheckboxGroupField`, `RadioField`, `ColorField`.

## Views

For tabs, filters, long lists and anything else where a button only changes what a message shows, extend `View`. A button from its `with` says what the state is next, and pressing it renders again:

```ts
class Bans extends View {
  id = 'bans';
  override state = { by: String, sort: String, from: Number };

  async render({ by, sort, from }: View.State<Bans>, interaction: View.Interaction<Bans>) {
    if (interaction.user.id !== by) {
      await interaction.reply({ content: 'Not for you', flags: MessageFlags.Ephemeral });
      return; // Nothing, to leave the message as it is
    }

    const names = await listBans(sort);
    return {
      content: names.slice(from, from + 10).join('\n') || 'Nobody',
      components: [
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          Bans.with({ by, sort: 'name', from: 0 }, { label: 'By name', disabled: sort === 'name' }),
          Bans.with({ by, sort: 'date', from: 0 }, { label: 'By date', disabled: sort === 'date' }),
        ),
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          Bans.with({ by, sort, from: from - 10 }, { label: 'Back', disabled: from === 0 }),
          Bans.with(
            { by, sort, from: from + 10 },
            { label: 'Next', disabled: from + 10 >= names.length },
          ),
        ),
      ],
    };
  }
}
```

- Send it with `await Bans.send(interaction, { by: interaction.user.id, sort: 'name', from: 0 })`, and list it in `actions`.
- A button that does something, such as unbanning, is a `Button`. Its `run` does it, then `Bans.update(interaction, state)` shows the view again on the same message. Menus and modals can too.
- Leave `interaction` out of `render` if it is not needed. The view can then also be sent with `send(channel, state)` or `send(user, state)`, and changed later with `update(message, state)`, such as from an event or task. A newer update replaces one still waiting for the same message and client, so do not queue or throttle edits yourself.
- With plain objects in place of builders, say that `render` gives a `Promise<View.Rendered>`.

## Middlewares and permissions

A middleware runs around a command or action. Without `next()`, nothing after it runs, so say why:

```ts
class OwnerOnly extends Middleware {
  async run(interaction: RepliableInteraction, next: Middleware.Next) {
    if (interaction.user.id === ownerId) return next();
    await interaction.reply({ content: 'Not for you', flags: MessageFlags.Ephemeral });
  }
}
```

The app's run first, then the group's, then the command's own. **Actions do not get the middlewares of the command that sent them**, so list them on the action too. None run for autocomplete.

`UserPermissions`, `BotPermissions` and `Purchases` are there to extend. After `UserPermissions`, `guild` and `member` are known to be there:

```ts
class ModeratorsOnly extends UserPermissions {
  permissions = PermissionFlagsBits.BanMembers;

  async denied(interaction: RepliableInteraction) {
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
  // Hides it, though the admins of a server can change that, so the middleware is the real check
  override defaultMemberPermissions = PermissionFlagsBits.BanMembers;
  override contexts = [InteractionContextType.Guild];
  override middlewares = [ModeratorsOnly];

  async run(interaction: Command.Interaction<Ban>, { who }: Command.Options<Ban>) {
    await interaction.guild.ban(who, {}, `By ${interaction.user.username}`);
    await interaction.reply(`Banned ${who}`);
  }
}
```

These only look at permissions. Before changing someone, check `await interaction.member.outranks(target)` too, as whoever has the higher role wins.

There is no built-in cooldown. Write a middleware for it, as in the [cooldowns guide](https://at.js.org/everyone/cooldowns.mdx).

## Events and tasks

Commands and buttons do not need the gateway. Messages, members and most other events do. The plugin of an event has to be on the client:

```ts
class Welcome extends Event<Gateway> {
  readonly name = Gateway.Events.GuildMemberAdd; // readonly, or the types are lost

  async run(...[member]: Event.Args<Welcome>) {
    await member.user.send(`Welcome to ${member.guild}`);
  }
}

class DailyQuestion extends Task {
  id = 'daily-question';
  override schedule = '0 9 * * MON'; // Cron, in UTC

  async run() {
    const channel = await this.client.channels.fetch(channelId);
    if (channel instanceof TextChannel) await channel.send('What are you reading?');
  }
}

class Remind extends Task {
  id = 'remind';
  override state = { user: String, text: String }; // Instead of a schedule, not as well

  async run({ user, text }: Task.State<Remind>) {
    await (await this.client.users.fetch(user)).send(text);
  }
}

// Once, at a Date. The id is optional, and the same one again moves it
await Remind.at(when, { user: interaction.user.id, text }, { id: 'tea' });
await Remind.cancel('tea');

const app = new App({
  client,
  commands: [RemindMe],
  plugins: [new Schedule({ tasks: [DailyQuestion, Remind], store })],
});
```

`Task`, `Schedule` and `SqlStore` are from `@ateveryone/schedule`, which has to be installed.

Events and tasks have `this.client`, and `actions` for what they send. Commands and actions use `interaction.client`. For anything at a certain time, such as a reminder or the end of a temporary ban, use `at` and not `setTimeout`. `this.client` of a task only works in `run`, not in its fields.

If `run` throws, a time from `at` is tried again from the beginning, up to four times over about two and a half hours. So do not write retries, and check for anything that must not happen twice. Catch what would never work, such as a DM to someone who blocked the bot. A task with a `schedule` just waits for its next time.

The `store` is `new SqlStore(sql)` for a Postgres package with a tag, or `new SqlStore((sql, ...values) => database.prepare(sql.join('?')).all(...values))` for `node:sqlite`. For others, see the [tasks guide](https://at.js.org/everyone/tasks.mdx). The same one can go to `Gateway`.

## Registering

```sh
pnpm ateveryone deploy src/app.ts --dry-run       # + new, ~ changed, - gone
pnpm ateveryone deploy src/app.ts --guild 1234    # Only in one server, for testing
pnpm ateveryone deploy src/app.ts                 # Everywhere
```

This replaces every command the application has there, so ask before running it without `--dry-run` or `--guild` on a bot that people use. The file has to `export const app`. It reads `.env`. It loads TypeScript as it is on Node 22.18 or later, if imports end in `.ts`.

A file that starts the bot by itself must not be given to `deploy`, as importing it would start it. Those call `await app.register()` in code.

## Hosting

Keep the app in `src/app.ts` as `export const app`, and call it from the file the host runs. There is no `app.fetch` or `app.start`, and an app cannot be the default export itself.

| Where                      | How                                                                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Cloudflare Workers         | `export default { fetch: (request, env, context) => app.handle(request, context) }`, with the `nodejs_compat` flag for `process.env` |
| Bun, Deno                  | `export default { fetch: (request) => app.handle(request) }`                                                                         |
| Vercel and such            | `app.handle(request, { waitUntil })`                                                                                                 |
| Node, over HTTP            | `createServer(toNodeHandler(app))`, from `ateveryone/node`                                                                           |
| AWS Lambda                 | `export const handler = toLambdaHandler(app)`, from `ateveryone/lambda`                                                              |
| Anywhere, over the gateway | `await app.connect()`                                                                                                                |

- On Workers, `client` has to be a function that makes one, or requests lose calls. Nothing in memory lasts between requests, so use a store.
- Over HTTP, the address goes in the developer portal as the Interactions Endpoint URL. Locally, `wrangler dev --tunnel --env-file .env` gives one.
- Tasks need `await app.connect()` on anything that stays on, over HTTP too. Elsewhere, have the host call `app.tick(context)` every minute, such as from `scheduled` on Workers with `"crons": ["* * * * *"]`. The schedules themselves only go in the tasks.

Over the gateway, share one client:

```ts
const client = new Client({
  env: { token: process.env.DISCORD_TOKEN },
  plugins: [new Gateway({ intents: GatewayIntentBits.Guilds | GatewayIntentBits.GuildMembers })],
});
client.on(Gateway.Events.Error, console.error); // Without this, a listener that throws stops the bot

const app = new App({ client, commands: [Ban], events: [Welcome] });
await app.register();
await app.connect();
```

## Not discord.js

| Habit                                        | Here                                                          |
| -------------------------------------------- | ------------------------------------------------------------- |
| `new SlashCommandBuilder()`                  | A `Command` class                                             |
| `client.on('interactionCreate', ...)`        | Nothing, the app finds the class                              |
| `interaction.options.getUser('who')`         | The second argument of `run`                                  |
| Collectors, or `awaitModalSubmit`            | A `Button`, select or `Modal` class, with `state`             |
| `customId: 'hug:' + id`, then splitting it   | `state` and `with`                                            |
| `ephemeral: true`                            | `flags: MessageFlags.Ephemeral`                               |
| `client.login(token)`                        | `app.connect()` for the gateway, nothing over HTTP            |
| `guild.members.cache.get(id)`                | `await guild.members.fetch(id)`, as nothing is cached for you |
| A script that calls `rest.put(Routes...)`    | `ateveryone deploy`                                           |
| One `try`/`catch` around everything to reply | A middleware around `next()`                                  |

## When it does not work

| Symptom                                               | Look at                                                                              |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Pressing a button or sending a modal fails            | It is not in the `actions` of what sent it                                           |
| The command is not in Discord, or has the old options | It was not registered again, or is registered in another server                      |
| Each command shows twice                              | It is registered both everywhere and in that server                                  |
| `run` options are all `any` or `undefined`            | `options` has a type annotation, or `run` is not typed with its own class            |
| Discord refuses the Interactions Endpoint URL         | The bot is not running, or `DISCORD_PUBLIC_KEY` is wrong                             |
| `expects different state from what it was sent with`  | The button was sent before its `state` changed                                       |
| An event never comes                                  | The gateway does not have its intent, or it needs turning on in the developer portal |
| `Unknown interaction`                                 | More than three seconds before answering. Defer first                                |

## More

- **Translations**, with `@ateveryone/saykit`: [guide](https://at.js.org/everyone/translations.mdx). It needs a build step.
- **Linked roles**, with `LinkedRole`: [guide](https://at.js.org/everyone/linked-roles.mdx)
- **Plugins of an app**, for what middlewares cannot do, such as running around every event and task too with `prepare({ interaction, event, task }, next)`. They extend `Plugin` from `ateveryone`, and go on the app, while ones such as `Gateway` go on the client: [guide](https://at.js.org/everyone/plugins.mdx)
- **A few gateway events in a serverless bot**, or the gateway with no server: [hosting](https://at.js.org/everyone/hosting.mdx)
