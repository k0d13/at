---
name: atsomeone
description: Use when talking to Discord with @someone (the `atsomeone`, `@atsomeone/http` or `@atsomeone/gateway` packages), or when code uses Client, Interactions, Gateway, WebhookEvents, OAuth2, Relay or Voice from them. Covers the client, fetching, events and which plugin to use, answering interactions, messages, caching, hosting, and the discord.js habits that do not work here.
---

# @someone

A serverless first Discord library for TypeScript, `atsomeone` on npm. It has a client, and a class for everything Discord sends. Events come from plugins, over HTTP or the gateway.

This is not discord.js, though the names are often close. Do not guess a method from discord.js: look at the types in `node_modules/atsomeone/dist`, or the docs.

- Docs: https://at.js.org/someone, with every page listed in https://at.js.org/llms.txt
- Every class and its methods: https://at.js.org/someone/api/atsomeone.mdx
- Bots to copy from: https://github.com/k0d13/at/tree/main/examples

It is early, so anything can change between versions. Every `atsomeone` and `@atsomeone/*` package has to be on the same version.

For a bot with more than a few commands, use @everyone (`ateveryone`) on top, where each command and button is a class. If the project has it, write commands that way and read the `ateveryone` skill if it is installed.

## The client

By itself it is enough for a script, with no plugins and nothing to connect:

```ts
import { Client } from 'atsomeone';

const client = new Client({ env: { token: process.env.DISCORD_TOKEN } });

const guild = await client.guilds.fetch(guildId);
const member = await guild.members.fetch(userId);
await member.addRole(roleId, 'Asked nicely');
```

`env` takes what the plugins need, and TypeScript says if one is missing: `token` always, `publicKey` for `Interactions` and `WebhookEvents`, `clientId` and `clientSecret` for `OAuth2`, and `relaySecret` for `Relay` and `RelayedEvents`.

| To get                | Use                                                |
| --------------------- | -------------------------------------------------- |
| A server              | `client.guilds.fetch(id)`                          |
| A channel             | `client.channels.fetch(id)`                        |
| A user                | `client.users.fetch(id)`                           |
| A member, or everyone | `guild.members.fetch(id)`, `guild.members.fetch()` |
| The bot as a member   | `guild.members.fetchMe()`                          |
| A role, or all        | `guild.roles.fetch(id)`, `guild.roles.fetch()`     |
| A message             | `channel.fetchMessage(id)`                         |
| The bot itself        | `client.user.fetch()`, `client.fetchApplication()` |

## Rules that matter

1. **Nothing is cached unless asked.** `cache` is empty without `cache` limits on the client. Fetching by id, such as `guild.members.fetch(id)`, gives the cached one if there is one, and `{ force: true }` after the id or `member.fetch()` always asks Discord. Do not read `cache` without checking that the client has them.
2. **Things can be partial.** `interaction.guild` is often a `PartialGuild` with only an id. `complete()` says if it is all there, and `fetch()` gets the rest. Methods that only need an id, such as `guild.ban(user)`, work anyway.
3. **Everything is camel case**, to read and to send: `customId`, `iconUrl`, `maxLength`. Only `client.api` has Discord's own names, in snake case. Use it for what has no method.
4. **Enums, not strings.** They are in `discord-api-types/v10`. Join flags with `|`, or give a list.
5. **Put things in a string to mention them.** `${user}`, `${channel}` and `${role}` are mentions. For a name, use `displayName` or `name`.
6. **Everything has a `client`**, such as `interaction.client`, so do not pass one around.
7. **Most changes take a reason last**, for the audit log: `member.kick('Rule 3')`, `channel.edit({ name }, 'Tidying')`.

## Events

| Plugin          | From                             | For                                              | Needs               |
| --------------- | -------------------------------- | ------------------------------------------------ | ------------------- |
| `Interactions`  | `@atsomeone/http/interactions`   | Commands, buttons and modals, over HTTP          | Anything serverless |
| `WebhookEvents` | `@atsomeone/http/webhook-events` | Installs and purchases, over HTTP                | Anything serverless |
| `OAuth2`        | `@atsomeone/http/oauth2`         | People logging in with Discord                   | Anything serverless |
| `Gateway`       | `@atsomeone/gateway`             | Everything else, such as messages and members    | Something always on |
| `RelayedEvents` | `@atsomeone/gateway/relay`       | A few gateway events, sent on by a small process | Both                |
| `Voice`         | `@atsomeone/gateway/voice`       | Joining voice channels, beside `Gateway`         | Something always on |

A bot with only commands and buttons does not need the gateway. Listen with `client.on` and the names on the plugin, not strings. The names are Discord's, so it is `MessageCreate` and `InteractionCreate`.

### Over HTTP

```ts title="src/index.ts"
import { Interactions } from '@atsomeone/http/interactions';
import { Client, type Plugin } from 'atsomeone';
import { ApplicationCommandOptionType } from 'discord-api-types/v10';

export default {
  fetch(request: Request, _env: unknown, ctx: Plugin.RequestContext) {
    const client = new Client({
      env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
      plugins: [new Interactions()],
    });

    client.on(Interactions.Events.InteractionCreate, async (interaction) => {
      if (interaction.isCommand() && interaction.commandName === 'hug') {
        const who = interaction.options.get('who', ApplicationCommandOptionType.User, true);
        await interaction.reply(`${interaction.user} hugs ${who}`);
      }
    });

    return client.handle(request, ctx);
  },
};
```

- On Cloudflare Workers, make the client inside `fetch` as here. A shared one loses calls. Turn on `nodejs_compat` for `process.env`.
- `handle` gives a request to the plugin it is for, so several can share an address. It checks the signature, so do not do it yourself. It needs a `waitUntil`, for work after the response: `ctx` on Workers, `{ waitUntil }` from `@vercel/functions` on Vercel, or `{ waitUntil: (work) => work.catch(console.error) }` on a server.
- `handle` throws if no listener answers the interaction.
- The address goes in the developer portal as the Interactions Endpoint URL, while the bot is running.

### Over the gateway

```ts
import { Gateway } from '@atsomeone/gateway';
import { Client } from 'atsomeone';
import { GatewayIntentBits } from 'discord-api-types/v10';

const client = new Client({
  env: { token: process.env.DISCORD_TOKEN },
  plugins: [
    new Gateway({ intents: GatewayIntentBits.GuildMessages | GatewayIntentBits.MessageContent }),
  ],
});

client.on(Gateway.Events.Error, console.error); // Without this, a listener that throws stops the bot
client.on(Gateway.Events.MessageCreate, async (message) => {
  if (message.author.bot) return;
  if (message.content === 'ping') await message.reply('pong');
});

await client.connect();
```

- `GuildMembers`, `GuildPresences` and `MessageContent` also have to be turned on in the developer portal. Without `MessageContent`, the `content` of most messages is empty.
- `connect()` is done once the bot is ready, so there is no ready event to wait for.
- It can also run in a [Durable Object](https://at.js.org/someone/durable-objects.mdx), with no server.

## Interactions

There is one event for all of them, so check which it is:

| Check              | For                                  | Has                                                     |
| ------------------ | ------------------------------------ | ------------------------------------------------------- |
| `isCommand()`      | Slash commands, and right click ones | `commandName`, `options`, `targetUser`, `targetMessage` |
| `isComponent()`    | Buttons and select menus             | `customId`, `values`, `message`                         |
| `isModal()`        | Modals that were submitted           | `customId`, `fields`                                    |
| `isAutocomplete()` | Someone typing an option             | `options.focused`, `respond()`                          |

Answer once, within three seconds, with one of `reply`, `deferReply`, `showModal`, `update` or `deferUpdate`. `update` changes the message a button is on. After that, use `editReply`, `deleteReply` and `followUp`, for up to 15 minutes:

```ts
await interaction.deferReply({ flags: MessageFlags.Ephemeral }); // Chosen now, not in editReply
const report = await makeReport();
await interaction.editReply(report);
```

Register commands from a script, not each time a serverless bot runs. `set` replaces every command there is:

```ts
const application = await client.fetchApplication();
await application.commands.set([{ name: 'hi', description: 'Say hi' }]);
await application.commandsIn(guildId).set([]); // Those of one server
```

## Messages

```ts
const message = await channel.send({
  flags: MessageFlags.IsComponentsV2,
  components: [
    {
      type: ComponentType.Container,
      accentColor: 0x5865f2,
      components: [{ type: ComponentType.TextDisplay, content: '### A title\n-# From a bot' }],
    },
    {
      type: ComponentType.ActionRow,
      components: [
        {
          type: ComponentType.Button,
          style: ButtonStyle.Primary,
          label: 'Press',
          customId: 'press',
        },
      ],
    },
  ],
});
await message.react('👋');

const latest = await channel.fetchMessages({ limit: 50 });
await channel.deleteMessages([...latest.values()], 'Clearing up'); // Under two weeks old
```

Builders from `@discordjs/builders` work anywhere in what is sent. Prefer components v2 to embeds. They need `flags: MessageFlags.IsComponentsV2`, and no `content` or `embeds`. Unlike an embed, their text can mention people, so give `allowedMentions` when someone else wrote it.

Narrow channels by `channel.type === ChannelType.GuildText`, or with `instanceof` for what they can do: a `TextChannel` has messages, a `GuildChannel` has permissions, and a `GuildThreadedChannel` has threads.

## Caching

Only with the gateway to keep it up to date, and only for what is used:

```ts
const client = new Client({
  env: { token: process.env.DISCORD_TOKEN },
  plugins: [new Gateway({ intents: GatewayIntentBits.Guilds })],
  cache: { guilds: Infinity, roles: Infinity, messages: 1000 },
});
```

`roles`, `members` and `voiceStates` need `guilds` too, or the client throws. Without the `GuildMembers` intent, cached members go out of date, so do not cache them, or fetch with `{ force: true }` before going by their roles. Deleted messages are only an id, unless `messages` is cached.

Update events end with how it was, or `undefined` if that was not cached:

```ts
client.on(Gateway.Events.GuildMemberUpdate, (member, old) => {
  if (old && old.displayName !== member.displayName)
    console.log(`${old.displayName} has a new name`);
});
```

`edit` gives a new object, and leaves the one it was called on and the cache as they were. The cache changes once the event comes, so do not read it, or `member.roleIds`, right after a change.

With a `store` on the `Gateway`, all but messages is still cached after a restart.

## Not discord.js

| Habit                                  | Here                                                            |
| -------------------------------------- | --------------------------------------------------------------- |
| `new Client({ intents })`              | `new Gateway({ intents })` in `plugins`, if it is needed at all |
| `client.login(token)`                  | `env: { token }`, then `client.connect()`                       |
| `client.on('messageCreate')`           | `client.on(Gateway.Events.MessageCreate)`                       |
| `isChatInputCommand()`, `isButton()`   | `isCommand()`, `isComponent()`                                  |
| `options.getString('name')`            | `options.get('name', ApplicationCommandOptionType.String)`      |
| `fields.getTextInputValue('name')`     | `fields.get('name')`                                            |
| `ephemeral: true`                      | `flags: MessageFlags.Ephemeral`                                 |
| `guild.members.cache.get(id)`          | `await guild.members.fetch(id)`                                 |
| `guild.members.fetch({ user, force })` | `await guild.members.fetch(user, { force: true })`              |
| `(oldMember, newMember) =>`            | `(member, old) =>`                                              |
| `member.roles.add(role)`               | `member.addRole(role)`                                          |
| `member.permissionsIn(channel)`        | `await member.fetchPermissions(channel)`                        |
| `member.permissions`                   | `await member.fetchPermissions()`                               |
| `role.comparePositionTo(other)`        | `await member.outranks(memberOrRole)`                           |
| `client.user.setUsername(name)`        | `client.user.edit({ username: name })`                          |
| `client.user.setActivity(...)`         | `client.user.setPresence({ activity })`, with `Gateway`         |
| `guild.members.me`                     | `await guild.members.fetchMe()`                                 |
| `guild.channels.create(...)`           | `guild.createChannel(...)`                                      |
| `channel.messages.fetch(id)`           | `channel.fetchMessage(id)`                                      |
| `channel.bulkDelete(n)`                | `channel.fetchMessages`, then `channel.deleteMessages`          |
| `member.timeout(ms)`                   | `member.timeout(new Date(Date.now() + ms))`                     |
| `(oldMessage, newMessage) =>`          | `(message) =>`                                                  |
| Collectors                             | A listener that matches the `customId`, or @everyone            |

## More

- Moderation, members, channels and servers: [guides](https://at.js.org/llms.txt)
- [A relay](https://at.js.org/someone/relay.mdx), for a serverless bot that hears a few gateway events
- [Voice](https://at.js.org/someone/voice.mdx), which needs a server with UDP
- [OAuth2](https://at.js.org/someone/oauth2.mdx), to have people log in
- [Writing a plugin](https://at.js.org/someone/custom-plugins.mdx)
