# Bitzer and Maclary

> Two Discord frameworks, built on the discord.js core packages.

- **Bitzer** talks to Discord. It has the client, and a class for everything Discord sends.
- **Maclary** is for what your bot does. Each command and button is a class, with preconditions for who can use them.

Maclary runs on a Bitzer client, and Bitzer works just as well without it. Neither keeps anything between events unless asked, so they suit serverless first.

They are named after Hairy Maclary and his friend Bitzer Maloney.

> [!WARNING]
> Both are early. Bitzer covers guilds, channels, members, roles, users, messages, emojis, stickers, polls, invites, webhooks, bans, scheduled events, voice states, entitlements, interactions and application commands, and only some of each. Maclary covers slash, user and message commands, autocomplete, buttons, select menus, modals, preconditions, events and extensions.

| Package                                              | What it does                                                         |
| ---------------------------------------------------- | -------------------------------------------------------------------- |
| [`bitzer`](./packages/bitzer)                        | The client, resources, managers and plugin support                   |
| [`@bitzer/http`](./packages/bitzer-http)             | Receives interactions and webhook events over HTTP                   |
| [`@bitzer/gateway`](./packages/bitzer-gateway)       | Receives events over a WebSocket, also on Cloudflare, or relays them |
| [`maclary`](./packages/maclary)                      | The app, commands and actions, and the command line                  |
| [`@maclary/cooldowns`](./packages/maclary-cooldowns) | Cooldowns for commands and actions                                   |
| [`@maclary/saykit`](./packages/maclary-saykit)       | Translates commands and actions with SayKit                          |

There is [an example for each big feature](./examples).

## Bitzer

The client only speaks REST. It gets events from plugins, over HTTP or the gateway.

### Events

Events reach `client.on` the same way wherever they come from, so a listener does not care which plugin is behind it.

#### Serverless

```ts
import { Interactions } from '@bitzer/http/interactions';
import { Client } from 'bitzer';

export default {
  fetch(request, env, ctx) {
    const client = new Client({
      env: { token: env.DISCORD_TOKEN, publicKey: env.DISCORD_PUBLIC_KEY },
      plugins: [new Interactions()],
    });

    client.on('interactionCreate', async (interaction) => {
      if (interaction.isCommand()) await interaction.reply(`Hi ${interaction.user}`);
    });

    return client.plugin(Interactions).handle(request, ctx);
  },
};
```

On Cloudflare Workers, create the client inside `fetch` as above. Requests there cannot wait on each other, so sharing one client loses calls that queue behind another request's. Elsewhere one client can be shared.

`handle` needs a `waitUntil` for work that carries on after the response: `ctx` on Workers, `{ waitUntil }` from `@vercel/functions` on Vercel, or on a server your own, such as `(work) => work.catch(console.error)`.

`WebhookEvents`, from `@bitzer/http/webhook-events`, is used the same way, on its own URL. Discord repeats an event if a listener throws or takes over three seconds, so expect duplicates.

#### Gateway

```ts
import { Gateway } from '@bitzer/gateway';
import { Client } from 'bitzer';
import { GatewayIntentBits } from 'discord-api-types/v10';

const client = new Client({
  env: { token: process.env.DISCORD_TOKEN },
  plugins: [new Gateway({ intents: GatewayIntentBits.GuildMessages })],
});

client.on('messageCreate', (message) => {
  console.log(`${message.author.displayName}: ${message.content}`);
});

await client.plugin(Gateway).connect();
```

`connect()` is done once the bot is ready, and throws if Discord refuses it, such as for a wrong token.

Bots in more than 2,500 servers need several connections, which it opens by itself, as many as Discord suggests.

To carry on after a restart and get the events that were missed, give it a `store` that outlasts the process, such as this for Redis:

```ts
const store: Gateway.Store = {
  get: async (key) => JSON.parse((await redis.get(key)) ?? 'null'),
  put: (key, value) => redis.set(key, JSON.stringify(value)),
  delete: (key) => redis.del(key),
};

new Gateway({ intents: GatewayIntentBits.GuildMessages, store });
```

Discord only waits a few minutes, and after a crash the last 30 seconds of events can come again. With a `cache` it starts over instead, to fill it, so events in between are lost.

Add `client.on('error', console.error)` to hear about listeners that throw. Without it, one that does stops the process.

#### Gateway events, serverless

Most events only come over the gateway, which needs something that is always running. That can be a Durable Object on Cloudflare, or a small process anywhere that relays them.

##### In a Durable Object

`Gateway` also runs in a Cloudflare [Durable Object](https://developers.cloudflare.com/durable-objects), so there is no server to run. The object's storage is already a `store`, and listeners run in there too:

```ts
import { Gateway } from '@bitzer/gateway';
import { DurableObject } from 'cloudflare:workers';

export class Bot extends DurableObject {
  client = new Client({
    env: { token: process.env.DISCORD_TOKEN },
    plugins: [new Gateway({ store: this.ctx.storage, intents: GatewayIntentBits.GuildMembers })],
  });

  // Not called connect, as that is something else on a Durable Object
  async start() {
    await this.client.plugin(Gateway).connect();
    // An object that nothing calls is shut down after a minute or two, so this keeps it going
    await this.ctx.storage.setAlarm(Date.now() + 30_000);
  }

  async alarm() {
    await this.start();
  }
}

export default {
  async scheduled(event, env) {
    await env.BOT.getByName('bot').start();
  },
};
```

A cron trigger, such as every five minutes, starts it after you deploy and again if it ever stops. The [example](./examples/bitzer-durable-object) has the Wrangler config for it all.

- Cloudflare restarts objects now and then, and when you deploy, which is why it needs the `store`.
- It is always on, which uses about 10,800 GB-s a day. The free plan has 13,000, so one bot fits if nothing else in your account uses much.
- An object has 128 MB of memory, so a bot in a lot of servers is better off on one of your own.

##### With a relay

`Relay` sends the events you pick to the rest of your bot, from a process that does nothing else:

```ts
import { Gateway } from '@bitzer/gateway';
import { Relay } from '@bitzer/gateway/relay';

const client = new Client({
  env: { token: process.env.DISCORD_TOKEN, relaySecret: process.env.RELAY_SECRET },
  plugins: [
    new Gateway({ intents: GatewayIntentBits.GuildMembers }),
    new Relay({ url: 'https://bot.example.com', events: ['guildMemberAdd'] }),
  ],
});

client.on('error', console.error); // Such as when an event could not be sent
await client.plugin(Gateway).connect();
```

The bot receives them with the `RelayedEvents` plugin, also from `@bitzer/gateway/relay`, and the same `relaySecret`, which can be anything long and random. Listeners get what they would from the gateway.

- An event is tried four times, over about 20 seconds, if the bot cannot be reached or has a server error. After that it is lost, so do not rely on getting every one.
- Events can arrive out of order, and now and then twice.
- `guildCreate` is only sent for servers the bot has just joined.

### Reaching the client

Everything Bitzer gives you has the `client` it came from, so there is no need to keep one around:

```ts
const channel = await interaction.client.channels.fetch(channelId);
```

### Payloads

Anything you send is in camel case, and any part of it can be a builder from `@discordjs/builders`. `client.api` is there for what Bitzer does not cover, and takes Discord's own names.

```ts
await interaction.reply({
  embeds: [{ title: 'Hi', footer: { text: 'Bitzer', iconUrl } }],
  components: [new ActionRowBuilder<ButtonBuilder>().addComponents(button)],
  flags: MessageFlags.Ephemeral,
});

const application = await client.fetchApplication();
await application.commands.create(new SlashCommandBuilder().setName('hi').setDescription('Say hi'));
```

### Images

Anything with an image has a method for its URL, which is undefined if there is no image. `displayAvatarUrl` always gives one, as Discord has its own for people without:

```ts
guild.iconUrl({ size: 256 });
user.displayAvatarUrl({ extension: 'png' });
```

### Caching

Nothing is cached unless you ask, and each limit drops whatever Discord mentioned least recently.

```ts
const client = new Client({
  env: { token: process.env.DISCORD_TOKEN },
  plugins: [new Gateway({ intents: GatewayIntentBits.Guilds })],
  cache: { guilds: Infinity, channels: Infinity, roles: Infinity, members: 200, users: 1000 },
});
```

Roles, members and `voiceStates` are kept per guild, on the guild, so they need `guilds` too. The gateway keeps them all up to date, as far as its intents allow: without `GuildMembers`, member changes go unseen. With no gateway, a cache only changes when you fetch.

Update events for these also pass the resource as it was, if it was cached:

```ts
client.on('guildMemberUpdate', (member, old) => {
  if (old && old.user.username !== member.user.username) console.log('Renamed');
});
```

Voice states are worth caching for the same reason, as Discord only says where someone is now:

```ts
client.on('voiceStateUpdate', (state, old) => {
  if (state.channel && !old?.channel) console.log(`${state.user} joined ${state.channel}`);
});
```

`guildCreate` comes for every server each time the bot connects, so it also says whether the bot just joined:

```ts
client.on('guildCreate', (guild, joined) => {
  if (joined) console.log(`Added to ${guild}`);
});
```

Embeds and components are classes too, including components v2, and can be sent again as they are:

```ts
for (const component of message.components ?? []) {
  if (component instanceof ContainerComponent)
    console.log(component.accentColor, component.components);
}

const button = message.resolveComponent('confirm'); // However deep it is
```

## Maclary

```ts
import { Interactions } from '@bitzer/http/interactions';
import { Client } from 'bitzer';
import { ComponentType } from 'discord-api-types/v10';
import { App, Button, Command, UserOption } from 'maclary';

class Hug extends Command {
  name = 'hug';
  description = 'Hug someone';
  override options = { who: new UserOption({ description: 'Who to hug', required: true }) };
  override actions = [HugBack];

  async run(interaction: Command.Interaction<Hug>, { who }: Command.Options<Hug>) {
    const button = HugBack.with({ from: interaction.user.id });
    await interaction.reply({
      content: `Hugs ${who}`,
      components: [{ type: ComponentType.ActionRow, components: [button] }],
    });
  }
}

class HugBack extends Button {
  id = 'hug-back';
  label = 'Hug back';
  override state = { from: String };

  async run(interaction: Button.Interaction<HugBack>, { from }: Button.State<HugBack>) {
    await interaction.update({ content: `Hugged <@${from}> back`, components: [] });
  }
}

export default new App({
  client: () =>
    new Client({
      env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
      plugins: [new Interactions()],
    }),
  commands: [Hug],
});
```

That is a whole bot, ready to be a Cloudflare Worker with `nodejs_compat` on. `client` makes a client for each request, which Workers needs. Anywhere else it can also be a client you already have, to share it.

| To run it on               | Use                                                                        |
| -------------------------- | -------------------------------------------------------------------------- |
| Cloudflare Workers         | `export default app`                                                       |
| Vercel, Bun, Deno and such | `app.handle(request, { waitUntil })`, with `waitUntil` as for Bitzer above |
| Node, over HTTP            | `await app.listen(3000)`                                                   |
| Anything, over the gateway | `await app.start()`, with the `Gateway` plugin                             |

Over HTTP, `Interactions`, `WebhookEvents` and `RelayedEvents` can share one URL. With `RelayedEvents`, an `Event` works the same on a serverless host as over the gateway. In a Durable Object, call `app.start()` where Bitzer would call `connect()`.

#### Registering commands

Discord has to be told about commands whenever they change. `maclary deploy` reads the app from the file that exports it, and the token from `.env`:

```sh
maclary deploy src/app.ts
maclary deploy src/app.ts --guild 1234 # Only in one server, for testing
maclary deploy src/app.ts --dry-run    # Only show what would change
```

This replaces the commands already there. `await app.register()` does the same from code, for a bot that would rather do it as it starts.

The state of a button, select menu or modal is kept in its custom id, so nothing has to be stored between a message and a click. It has room for 100 characters, and is not secret.

List what a command sends in its `actions`, or it will not be answered. Actions have `actions` too, such as a button that opens a modal:

```ts
class Rename extends Button {
  id = 'rename';
  label = 'Rename';
  override state = { tag: String };
  override actions = [RenameModal];

  async run(interaction: Button.Interaction<Rename>, { tag }: Button.State<Rename>) {
    // The second part is for anything that differs this time
    await interaction.showModal(RenameModal.with({ tag }, { fields: { name: { value: tag } } }));
  }
}

class RenameModal extends Modal {
  id = 'rename-modal';
  title = 'Rename tag';
  override state = { tag: String };
  fields = { name: new TextField({ label: 'New name', maxLength: 50 }) };

  async run(
    interaction: Modal.Interaction<RenameModal>,
    { name }: Modal.Fields<RenameModal>,
    { tag }: Modal.State<RenameModal>,
  ) {
    await interaction.reply(`Renamed ${tag} to ${name}`);
  }
}
```

Select menus are given what was picked, so a `UserSelect` gets users:

```ts
class PickPlayers extends UserSelect {
  id = 'pick-players';
  override maxValues = 5;

  async run(interaction: UserSelect.Interaction<PickPlayers>, players: User[]) {
    await interaction.update({ content: `Playing: ${players.join(', ')}`, components: [] });
  }
}
```

Options can suggest as someone types. Preconditions are not checked for this, so do not suggest anything private.

```ts
new StringOption({
  description: 'Which colour',
  autocomplete: (interaction, typed) => colours.filter((name) => name.startsWith(typed)),
});
```

An option is called what its key is, unless it has a `name`.

A `CommandGroup` holds subcommands, which are ordinary commands, or other groups one deep. Its preconditions are checked before theirs.

```ts
class Tag extends CommandGroup {
  name = 'tag';
  description = 'Manage tags';
  commands = [TagShow, TagCreate];
}
```

A `UserCommand` or `MessageCommand` is used by right clicking one:

```ts
class AccountAge extends UserCommand {
  name = 'Account age';

  async run(interaction: UserCommand.Interaction<AccountAge>, user: User) {
    await interaction.reply(`${user} joined Discord on ${user.createdAt.toDateString()}`);
  }
}
```

An `Event` says which plugin it comes from. Its name has to be `readonly`, for TypeScript to know what `run` is given. An app only takes a client that has every event it uses. Not every event has something with a `client` on it, so the event itself has one, as `this.client`.

```ts
class Welcome extends Event<Gateway> {
  readonly name = 'guildMemberAdd';

  async run(...[member]: Event.Args<Welcome>) {
    await member.user.send(`Welcome to ${member.guild}`);
  }
}

const app = new App({ client, commands: [Tag, AccountAge], events: [Welcome] });
```

A precondition says whether something can run. The app's `denied` is given the one that said no, to answer however you like. Its class is the reason, and it can keep details in fields, as a new one is made for each check:

```ts
class OwnerOnly extends Precondition {
  check(interaction: RepliableInteraction) {
    return interaction.user.id === ownerId;
  }
}

class Ban extends Command {
  name = 'ban';
  override preconditions = [
    UserPermissions.with(PermissionFlagsBits.BanMembers),
    BotPermissions.with(PermissionFlagsBits.BanMembers),
  ];
}

const app = new App({
  client,
  commands: [Ban],
  async denied(interaction, by) {
    if (by instanceof UserPermissions) return interaction.reply(`You need ${by.missing}`);
    if (by instanceof BotPermissions) return interaction.reply(`I need ${by.missing}`);
    await interaction.reply('You cannot use this');
  },
});
```

- An app with preconditions has to have `denied`, or making it throws. Maclary says nothing by itself.
- `UserPermissions` and `BotPermissions` check what each can do in the channel. Neither looks at whose role is higher, so Discord can still refuse to ban someone above the bot.
- A precondition can say what an interaction is known to have after it. `GuildOnly` and `UserPermissions` do for `guild` and `member`, as neither passes outside of a server.
- Actions do not get the preconditions of the command that sent them, so give them their own if not everyone should press them.

Discord can also hide a command from people. A server's admins can change who sees it, so use a precondition too for a rule they should not change:

```ts
class Ban extends Command {
  name = 'ban';
  description = 'Ban someone';
  override defaultMemberPermissions = PermissionFlagsBits.BanMembers;
  override contexts = [InteractionContextType.Guild];
}
```

`integrationTypes` and `nsfw` work the same way. Discord takes these for a whole command, so set them on a group and not on what is in it.

### Extensions

An `Extension` adds to every command and action in an app. `prepare` runs around everything, including preconditions and autocomplete. `wrap` runs around only the command or action, once its preconditions pass. `describe` runs around how a command is registered. Here is one that times them:

```ts
class Timer extends Extension {
  override async wrap(
    interaction: RepliableInteraction,
    target: Extension.Target,
    next: () => Promise<void>,
  ) {
    const start = Date.now();
    await next();
    console.log(`${target.constructor.name} took ${Date.now() - start} ms`);
  }
}

const app = new App({ client, commands: [Hug], extensions: [new Timer()] });
```

#### Cooldowns

With `@maclary/cooldowns`, any command, button, menu or modal can have a `cooldown`, in seconds for each user:

```ts
class Hug extends Command {
  name = 'hug';
  override cooldown = 5;
}

const app = new App({
  client,
  commands: [Hug],
  extensions: [new Cooldowns({ store: new MemoryStore() })],
});
```

`MemoryStore` is for a bot that is one process. Serverless hosts do not share memory between requests, so use a store of your own there, such as this for Redis:

```ts
class RedisStore implements Cooldowns.Store {
  async start(key: string, seconds: number) {
    const started = await redis.set(key, 1, { nx: true, px: Math.ceil(seconds * 1000) });
    return started ? undefined : new Date(Date.now() + (await redis.pttl(key)));
  }
}
```

#### Translations

With `@maclary/saykit`, anything a bot says can be written with [SayKit](https://saykit.js.org), including the names of commands:

```ts
// i18n.ts
export const catalogue = createCatalogue({ en, fr });
export const scope = createScope(new AsyncLocalStorage());
export const { say } = scope;
```

```ts
class Hug extends Command {
  name = say`hug`;
  description = say`Hug someone`;
  override options = {
    who: new UserOption({ name: say`who`, description: say`Who to hug`, required: true }),
  };

  async run(interaction: Command.Interaction<Hug>, { who }: Command.Options<Hug>) {
    await interaction.reply(say`${interaction.user} hugs ${who}`);
  }
}

const app = new App({
  client,
  commands: [Hug],
  extensions: [new SayKit({ catalogue, scope })],
});
```

Commands are registered in every language, and replies are in the language of whoever used it. Put `SayKit` first, so that other extensions can use `say` too.

- `say` works in the fields of commands, actions and their options, in methods, and in `denied`.
- Keep mentions whole, as `${user}` or `${userMention(id)}`. SayKit puts invisible marks around each value, which break one written as `<@${id}>`.
- For something the whole server reads, get its language with `const say = catalogue.locale(catalogue.match(interaction.guildLocale))`.

SayKit compiles your code, so build it first and give `maclary deploy` the built file. [The example](./examples/maclary-saykit) is set up for this.

## Development

```sh
pnpm install
pnpm build
pnpm check
```

Build first: packages import each other through `dist`.
