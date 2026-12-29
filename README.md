# Bitzer and Maclary

> Two Discord frameworks, built on the discord.js core packages.

- **Bitzer** talks to Discord. It has the client, and a class for everything Discord sends.
- **Maclary** is for what your bot does. Each command and button is a class, with middlewares around it, such as for who can use it.

Maclary runs on a Bitzer client, and Bitzer works just as well without it. Neither keeps anything between events unless asked, so they suit serverless first.

They are named after Hairy Maclary and his friend Bitzer Maloney.

> [!WARNING]
> Both are early. Bitzer covers guilds, channels, members, roles, users, messages, emojis, stickers, polls, invites, webhooks, bans, scheduled events, stages, soundboards, voice states, audit logs, auto moderation, products, subscriptions, entitlements, interactions and application commands, and only some of each. Maclary covers slash, user and message commands, autocomplete, buttons, select menus, overflow menus, modals, middlewares, events and extensions.

| Package                                        | What it does                                                         |
| ---------------------------------------------- | -------------------------------------------------------------------- |
| [`bitzer`](./packages/bitzer)                  | The client, structures, managers and plugin support                  |
| [`@bitzer/http`](./packages/bitzer-http)       | Receives interactions and webhook events over HTTP                   |
| [`@bitzer/gateway`](./packages/bitzer-gateway) | Receives events over a WebSocket, also on Cloudflare, or relays them |
| [`maclary`](./packages/maclary)                | The app, commands and actions, and the command line                  |
| [`@maclary/saykit`](./packages/maclary-saykit) | Translates commands and actions with SayKit                          |

There is [an example for each big feature](./examples).

## Bitzer

The client only speaks REST. It gets events from plugins, over HTTP or the gateway.

### Events

Events reach `client.on` the same way wherever they come from, so a listener does not care which plugin is behind it. Each plugin has the names of its own, such as `Gateway.Events`.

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

    client.on(Interactions.Events.InteractionCreate, async (interaction) => {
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

client.on(Gateway.Events.MessageCreate, (message) => {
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

Add `client.on(Gateway.Events.Error, console.error)` to hear about listeners that throw. Without it, one that does stops the process.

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
    new Relay({ url: 'https://bot.example.com', events: [Gateway.Events.GuildMemberAdd] }),
  ],
});

client.on(Gateway.Events.Error, console.error); // Such as when an event could not be sent
await client.plugin(Gateway).connect();
```

The bot receives them with the `RelayedEvents` plugin, also from `@bitzer/gateway/relay`, and the same `relaySecret`, which can be anything long and random. Listeners get what they would from the gateway.

- An event is tried four times, over about 20 seconds, if the bot cannot be reached or has a server error. After that it is lost, so do not rely on getting every one.
- Events can arrive out of order, and now and then twice.
- `Gateway.Events.GuildCreate` is only sent for servers the bot has just joined.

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

### Kinds of channels

Each kind of channel has its own class, such as `GuildTextChannel`, `GuildForumChannel` and `ThreadChannel`, with only what it can do. Checking its type narrows it down:

```ts
const channel = await client.channels.fetch(channelId);
if (channel.type === ChannelType.GuildText) await channel.startThread({ name: 'Questions' });
if (channel.type === ChannelType.GuildVoice) console.log(channel.status);
```

Channels that come with an interaction have their class already, though maybe not every field. Where Discord only gives an id, such as `message.channel`, you get a plain `TextChannel` unless it is cached. That can still send, and `fetch` gives its real class:

```ts
await message.channel.send('Hi');
const full = await message.channel.fetch();
```

### Posts and threads

The posts of a forum are threads:

```ts
const post = await forum.createPost({
  name: 'Bot is down',
  message: { content: 'Since this morning' },
  appliedTags: [tagId],
});
await post.addMember(user);
await post.edit({ archived: true });

const open = await guild.fetchActiveThreads();
const old = await channel.fetchArchivedThreads({ limit: 10 });
```

### Permissions in a channel

`setPermissions` replaces what a role or member can do in one channel. Anything in neither list stays as it is for the rest of the server:

```ts
await channel.setPermissions(role, {
  allow: PermissionFlagsBits.ViewChannel,
  deny: [PermissionFlagsBits.SendMessages, PermissionFlagsBits.AddReactions],
});
await channel.clearPermissions(role);
```

### Moderation

```ts
const log = await guild.fetchAuditLog({ type: AuditLogEvent.MemberBanAdd, limit: 10 });
const { bannedIds, failedIds } = await guild.banMany(raiders, {}, 'Raid');

await guild.createAutoModerationRule({
  name: 'No invites',
  eventType: AutoModerationRuleEventType.MessageSend,
  triggerType: AutoModerationRuleTriggerType.Keyword,
  triggerMetadata: { keywordFilter: ['*discord.gg/*'] },
  actions: [{ type: AutoModerationActionType.BlockMessage }],
  enabled: true,
});
```

Over the gateway, `Gateway.Events.GuildAuditLogEntryCreate` gives each entry as it happens.

### Stages and sounds

```ts
const stage = await channel.startStage({ topic: 'Questions and answers' });
await stage.edit({ topic: 'Only questions' });
await stage.delete(); // Ends it

const sounds = await guild.fetchSoundboardSounds();
await voice.playSound(sounds.first()!);
```

Only voice channels can play sounds, and the bot has to be in there, which Bitzer does not do by itself.

### The bot itself

```ts
const me = await client.fetchMe();
await client.editMe({ username: 'Bitzer' });
await guild.editMe({ nick: 'Bitzer Maloney' }); // Only in one server

const guilds = await client.fetchGuilds(); // Up to 200 at a time
```

### Selling things

```ts
const application = await client.fetchApplication();
const products = await application.fetchProducts();
const bought = await application.fetchEntitlements({ user, excludeEnded: true });

// As if they had bought it, to try things out without paying
const test = await application.createTestEntitlement(products.first()!, user);
await test.delete();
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

Update events for these also pass the structure as it was, if it was cached:

```ts
client.on(Gateway.Events.GuildMemberUpdate, (member, old) => {
  if (old && old.user.username !== member.user.username) console.log('Renamed');
});
```

Voice states are worth caching for the same reason, as Discord only says where someone is now:

```ts
client.on(Gateway.Events.VoiceStateUpdate, (state, old) => {
  if (state.channel && !old?.channel) console.log(`${state.user} joined ${state.channel}`);
});
```

`Gateway.Events.GuildCreate` comes for every server each time the bot connects, so it also says whether the bot just joined:

```ts
client.on(Gateway.Events.GuildCreate, (guild, joined) => {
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

The state of a button, select menu, overflow item or modal is kept in its custom id, so nothing has to be stored between a message and a click. It has room for 100 characters, and is not secret.

The items of an overflow menu are actions too. Discord has these in preview, so your bot may not be able to send them yet:

```ts
class Delete extends OverflowItem {
  id = 'delete';
  label = 'Delete';
  override style = MenuActionItemStyle.Danger;
  override state = { note: String };

  async run(interaction: OverflowItem.Interaction<Delete>, { note }: OverflowItem.State<Delete>) {
    await interaction.reply(`Deleted ${note}`);
  }
}

const menu = {
  type: ComponentType.OverflowMenu,
  groups: [{ label: 'Note', components: [Edit.with({ note }), Delete.with({ note })] }],
} as const;
await interaction.reply({
  components: [{ type: ComponentType.ActionRow, components: [menu] }],
  flags: MessageFlags.IsComponentsV2,
});
```

Buttons, select menus and overflow items can also go inside builders from `@discordjs/builders`. For `addComponents`, which only takes builders, wrap one first, such as `new ButtonBuilder(HugBack.with({ from }))`:

```ts
const card = new ContainerBuilder()
  .addTextDisplayComponents((text) => text.setContent(`Hugs ${who}`))
  .addActionRowComponents({
    type: ComponentType.ActionRow,
    components: [HugBack.with({ from: interaction.user.id })],
  });
await interaction.reply({ components: [card], flags: MessageFlags.IsComponentsV2 });
```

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

Fields give what they are for, so `UserSelectField` gives users and `ColorField` gives a number, as an embed takes. Discord has colour pickers in preview, so your bot may not be able to use that one yet.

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

Options can suggest as someone types. Middlewares do not run around this, so do not suggest anything private.

```ts
new StringOption({
  description: 'Which colour',
  autocomplete: (interaction, typed) => colours.filter((name) => name.startsWith(typed)),
});
```

An option is called what its key is, unless it has a `name`.

A `CommandGroup` holds subcommands, which are ordinary commands, or other groups one deep. Its middlewares run before theirs.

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
  readonly name = Gateway.Events.GuildMemberAdd;

  async run(...[member]: Event.Args<Welcome>) {
    await member.user.send(`Welcome to ${member.guild}`);
  }
}

const app = new App({ client, commands: [Tag, AccountAge], events: [Welcome] });
```

A middleware runs around a command or action. It calls `next` to carry on, and can do anything before or after that. Without calling it, nothing after it runs:

```ts
class OwnerOnly extends Middleware {
  async run(interaction: RepliableInteraction, next: Middleware.Next) {
    if (interaction.user.id === ownerId) return next();
    await interaction.reply('Only my owner can use this');
  }
}

class Restart extends Command {
  name = 'restart';
  override middlewares = [OwnerOnly];
}
```

They run in the order they are listed. A new one is made for each use, so it can keep things in fields. `run` is also given the command or action that was used, as its third argument.

`UserPermissions` and `BotPermissions` come with Maclary. They say nothing by themselves, so extend them with what to do when one says no:

```ts
class ModeratorsOnly extends UserPermissions {
  permissions = PermissionFlagsBits.BanMembers;

  async denied(interaction: RepliableInteraction) {
    await interaction.reply(`You need ${this.missing}`);
  }
}

class Ban extends Command {
  name = 'ban';
  override middlewares = [ModeratorsOnly];
}
```

- `UserPermissions` and `BotPermissions` check what each can do in the channel. Neither looks at whose role is higher, so Discord can still refuse to ban someone above the bot.
- A middleware can say what an interaction is known to have after it, as `Middleware<{ guild: Guild }>`. `UserPermissions` does for `guild` and `member`, as nobody passes it outside of a server.
- Actions do not get the middlewares of the command that sent them, so give them their own if not everyone should press them.

An app can have middlewares too, which run around every command and action, before any of their own. Here is one that times them:

```ts
class Timer extends Middleware {
  async run(_: RepliableInteraction, next: Middleware.Next, target: Middleware.Target) {
    const start = Date.now();
    await next();
    console.log(`${target.constructor.name} took ${Date.now() - start} ms`);
  }
}

const app = new App({ client, commands: [Ban], middlewares: [Timer] });
```

For cooldowns, there is [one to copy](./examples/maclary-cooldowns/src/cooldown.ts). List a cooldown after any that can say no, or being refused starts it.

Discord can also keep a command to servers with `contexts`, or hide it from people with `defaultMemberPermissions`. A server's admins can change who sees it, so use a middleware too for a rule they should not change:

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

An `Extension` does what a middleware cannot. `prepare` runs around everything, including middlewares and autocomplete. `describe` runs around how a command is registered.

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

Commands are registered in every language, and replies are in the language of whoever used it. Middlewares can use `say` too.

- `say` works in the fields of commands, actions and their options, and in methods.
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

Members that start with `~` are for the packages here to use between themselves. They are public to TypeScript, and sort last in autocomplete, but can change at any time.
