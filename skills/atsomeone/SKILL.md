---
name: atsomeone
description: Build or debug TypeScript Discord integrations using atsomeone, @atsomeone/http or @atsomeone/gateway. Use for client requests, event listeners, interactions, caching, OAuth2, gateway connections, relays and voice.
---

# @someone

Use `atsomeone` for Discord API requests and typed resources. Plugins add events over HTTP or a gateway connection. Match the project's existing host and plugin choices.

Check `node_modules/atsomeone/dist` and the relevant plugin types before borrowing a discord.js pattern. Keep `atsomeone` and its plugins on the same release when changing dependencies.

If the project already routes commands through `ateveryone`, use its command and action classes. Consult the `ateveryone` skill if available. A standalone client can handle interactions directly.

[Client docs](https://at.js.org/someone) · [API reference](https://at.js.org/someone/api/atsomeone.mdx) · [Documentation index](https://at.js.org/llms.txt) · [Example bots](https://github.com/k0d13/at/tree/main/examples)

## Client and resources

A script that only makes API requests needs a bot token. It can run without plugins or `client.connect()`.

```ts
import { Client } from 'atsomeone';

const client = new Client({ token: process.env.DISCORD_TOKEN });

const guild = await client.guilds.fetch(guildId);
const member = await guild.members.fetch(userId);
await member.roles.add(roleId, 'Asked nicely');
```

Every client needs `token`. Plugins take their own credentials: the same `token` for `Gateway`, `publicKey` for `Interactions` and `WebhookEvents`, `clientId` and `clientSecret` for `OAuth2`, and a shared `secret` for `Relay` and `RelayedEvents`.

| To get                      | Use                                                                                 |
| --------------------------- | ----------------------------------------------------------------------------------- |
| A server                    | `client.guilds.fetch(id)`                                                           |
| A channel                   | `client.channels.fetch(id)`                                                         |
| A user                      | `client.users.fetch(id)`                                                            |
| One, several or all members | `guild.members.fetch(id)`, `guild.members.fetch([id, id])`, `guild.members.fetch()` |
| The bot as a member         | `guild.members.fetchMe()`                                                           |
| One role or all roles       | `guild.roles.fetch(id)`, `guild.roles.fetch()`                                      |
| One or recent messages      | `channel.messages.fetch(id)`, `channel.messages.fetch()`                            |
| Servers the bot is in       | `client.guilds.fetch()`                                                             |
| The bot itself              | `client.user.fetch()`, `client.fetchApplication()`                                  |

### Resource conventions

- Caching is opt-in. Prefer `fetch(id)` to reading a cache directly. Pass `{ force: true }` or call `member.fetch()` for fresh data.
- Discord may supply a partial object such as `PartialGuild`. Narrow it with `complete()` or retrieve the full object with `fetch()`. Methods that require only the ID, such as `guild.bans.create(user)`, work on partial objects.
- Use camelCase fields such as `customId`, `iconUrl` and `maxLength`. For routes without a dedicated method, `client.api` uses Discord's snake_case fields.
- Import enums from `discord-api-types/v10`. Combine flags with bitwise OR or pass a list where the type accepts one.
- Interpolating `${user}`, `${channel}` or `${role}` produces a mention. Use `displayName` or `name` for plain text.
- Use the resource's own client, such as `interaction.client`. Most moderation and edit methods accept an audit log reason last.

## Events

| Plugin          | Import path                      | Purpose                               | Host                               |
| --------------- | -------------------------------- | ------------------------------------- | ---------------------------------- |
| `Interactions`  | `@atsomeone/http/interactions`   | Commands, components and modals       | HTTP                               |
| `WebhookEvents` | `@atsomeone/http/webhook-events` | Installations and purchases           | HTTP                               |
| `OAuth2`        | `@atsomeone/http/oauth2`         | Discord sign-in                       | HTTP                               |
| `Gateway`       | `@atsomeone/gateway`             | Live message, member and voice events | Persistent WebSocket               |
| `RelayedEvents` | `@atsomeone/gateway/relay`       | Selected gateway events               | HTTP receiver and persistent relay |
| `Voice`         | `@atsomeone/gateway/voice`       | Voice connections alongside `Gateway` | Long-running host with UDP         |

A bot that only handles commands and buttons can use HTTP. Register listeners with `client.on` and the installed plugin's event constants, such as `Interactions.Events.InteractionCreate` or `Gateway.Events.MessageCreate`.

### Over HTTP

```ts title="src/index.ts"
import { Interactions } from '@atsomeone/http/interactions';
import { Client, type Plugin } from 'atsomeone';

export default {
  fetch(request: Request, _env: unknown, ctx: Plugin.RequestContext) {
    const client = new Client({
      token: process.env.DISCORD_TOKEN,
      plugins: [new Interactions({ publicKey: process.env.DISCORD_PUBLIC_KEY })],
    });

    client.on(Interactions.Events.InteractionCreate, async (interaction) => {
      if (interaction.isChatInputCommand() && interaction.commandName === 'hug') {
        const who = interaction.options.getUser('who', true);
        await interaction.reply(`${interaction.user} hugs ${who}`);
      }
    });

    return client.handle(request, ctx);
  },
};
```

- On Workers, construct the client inside `fetch` to isolate queued calls. Enable `nodejs_compat` for `process.env`.
- A plugin's `request(request, next)` hook wraps every outgoing Discord API request. Edit `request` to change what is sent and return the response from `next()`. `request.fullRoute` and `request.body` can contain tokens. Log `Plugin.maskRoute(request.fullRoute)` instead, and never the raw body.
- `client.handle` routes requests to the first matching plugin. `Interactions` and `WebhookEvents` verify Discord signatures automatically.
- Supply a context with `waitUntil` for background work. Use `ctx` on Workers, `{ waitUntil }` from `@vercel/functions` on Vercel, or `{ waitUntil: (work) => work.catch(console.error) }` on a persistent server.
- The **Interactions Endpoint URL** must be live during verification. A listener must respond to every interaction.
- A failed listener, or an interaction without a response, emits `Client.Events.Error` with any plugin, and `handle` returns HTTP 500. Without an error listener, `handle` rejects.
- Each kind of error has its own class extending `SomeoneError`, such as `AlreadyRespondedError`, exported by the package that throws it. Check with `instanceof`, not the message. `error.data` has details for debugging. Requests that Discord rejects throw a `DiscordAPIError`, also exported from `atsomeone`.
- Webhook events may be delivered more than once. Guard against duplicate side effects if a listener fails or takes longer than three seconds.

### Over the gateway

```ts
import { Gateway } from '@atsomeone/gateway';
import { Client } from 'atsomeone';
import { GatewayIntentBits } from 'discord-api-types/v10';

const client = new Client({
  token: process.env.DISCORD_TOKEN,
  plugins: [
    new Gateway({
      token: process.env.DISCORD_TOKEN,
      intents: GatewayIntentBits.GuildMessages | GatewayIntentBits.MessageContent,
    }),
  ],
});

client.on(Client.Events.Error, console.error); // Handle listener errors
client.on(Gateway.Events.MessageCreate, async (message) => {
  if (message.author.bot) return;
  if (message.content === 'ping') await message.reply('pong');
});

await client.connect();
```

- Enable privileged intents in the developer portal as well as in code. These include `GuildMembers`, `GuildPresences` and `MessageContent`. Without `MessageContent`, most messages omit their text.
- `await client.connect()` resolves when the bot is ready. Register an error listener before connecting. Clear the **Interactions Endpoint URL** if the gateway should receive interactions.
- `client.gateway.ping` and `client.gateway.shards`, a collection by shard ID, report connection health. Listen to `Gateway.Events.ShardConnect` and `ShardDisconnect` for changes. For a ping command, subtract `interaction.createdAt` from the `createdAt` of the reply for the reply time, and time `await interaction.reply()` for the HTTP ping. Both also work without a gateway.
- `guild.members.fetch([id, id])` and `guild.members.fetch()` use the gateway when it is connected and HTTP otherwise. `presences: true` works only over the gateway, and needs the `GuildPresences` intent and a `presences` cache limit.
- `guild.shard` is the shard a server is on, or `undefined` if it is not in this process. `guild.shard?.send(payload)` sends a raw payload. With only a server ID, find the shard in `client.gateway.shards` with `shard.has(guildId)`.
- `guild.requestChannelInfo()` asks for the status and start time of active voice channels. It throws if the shard is not connected in this process or no answer arrives within 10 seconds.
- A [Durable Object](https://at.js.org/someone/durable-objects.mdx) can host a gateway connection. Voice requires a host with UDP support.

## Interactions

Narrow `InteractionCreate` with a type guard before accessing interaction-specific fields.

| Type guard             | Interaction                 | Available members               |
| ---------------------- | --------------------------- | ------------------------------- |
| `isCommand()`          | Any command                 | `commandName`, `showModal()`    |
| `isChatInputCommand()` | Chat input (slash) commands | `options`                       |
| `isUserCommand()`      | User context menu           | `targetUser`, `targetMember`    |
| `isMessageCommand()`   | Message context menu        | `targetMessage`                 |
| `isMessageComponent()` | Buttons and select menus    | `customId`, `values`, `message` |
| `isModalSubmit()`      | Modals that were submitted  | `customId`, `fields`            |
| `isAutocomplete()`     | Someone typing an option    | `options.focused`, `respond()`  |

Read options by type, as in `options.getString('name', true)`, and modal fields with methods such as `fields.getTextInputValue('name')`. An omitted option is `undefined` unless `true` marks it as required. Empty selections are empty collections or arrays.

Respond once within three seconds. Use `reply` or `deferReply` for a message, `showModal` to open a form, and `update` or `deferUpdate` to edit the originating message. Autocomplete uses `respond`. After a reply or deferral, `editReply`, `deleteReply` and `followUp` remain available for up to 15 minutes.

```ts
await interaction.deferReply({ flags: MessageFlags.Ephemeral }); // Chosen now, not in editReply
const report = await makeReport();
await interaction.editReply(report);
```

## Command registration

Register commands separately from serverless request handling. `create` adds or replaces one command. `set` replaces the entire command list in the selected scope. Check the application and scope before changing live registrations.

```ts
const application = await client.fetchApplication();
await application.commands.create({ name: 'hi', description: 'Say hi' });
// For a server-specific command, use application.commandsIn(guildId).create(...)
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
```

For bulk deletion, pass an array of 2–100 messages or IDs to `channel.messages.bulkDelete`. All messages must be less than two weeks old.

Message payloads accept plain objects and `@discordjs/builders`. With Components V2, set `MessageFlags.IsComponentsV2` and put all text in `components`. Omit `content` and `embeds`. For user-supplied text, restrict `allowedMentions` to prevent unintended mentions.

A forwarded message has no content of its own. Check `message.forwarded` and read `message.reference`.

Narrow a concrete channel with `channel.type === ChannelType.GuildText`. For shared capabilities, use `instanceof TextChannel` for messages, `GuildChannel` for permissions or `GuildThreadedChannel` for threads.

## Caching

Configure cache limits only for resources the bot uses. Gateway intents determine which changes the client receives.

```ts
const client = new Client({
  token: process.env.DISCORD_TOKEN,
  plugins: [
    new Gateway({
      token: process.env.DISCORD_TOKEN,
      intents: GatewayIntentBits.Guilds | GatewayIntentBits.GuildMessages,
    }),
  ],
  cache: { guilds: Infinity, roles: Infinity, messages: 1000 },
});
```

- `roles`, `members`, `voiceStates` and `presences` are per-guild caches. Each requires `guilds` caching.
- Without `GuildMembers`, cached roles on members can be stale. Force a fresh fetch before checking permissions or disable member caching.
- Update listeners receive the current object first and the previous value last, as in `(member, old) => ...`. An uncached previous value is `undefined`. Deleted message content requires a cached message.
- `presences` needs the privileged `GuildPresences` intent. Offline members are not cached, so a missing `member.presence` means offline or not received.
- An edit returns a new object. The original reference stays unchanged, and the cache updates when the gateway event arrives. Use the returned object or fetch fresh data for immediate follow-up checks.

## discord.js equivalents

Managers match discord.js where both have one, such as `member.roles.add(role)`, `guild.channels.create(options)`, `guild.bans.create(user)` and `channel.messages.fetch(id)`. An audit log reason is always the last argument rather than an option.

| discord.js pattern                                 | @someone equivalent                                                                                            |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `new Client({ intents })`                          | `new Gateway({ token, intents })` in `plugins` for gateway delivery                                            |
| `client.login(token)`                              | `new Client({ token })` and `client.connect()` for connection-based plugins                                    |
| `isButton()`, `isStringSelectMenu()`               | `isMessageComponent()`, then `componentType`                                                                   |
| `options.getSubcommand()`, `options.getFocused()`  | `options.subcommand`, `options.focused`                                                                        |
| `null` for an omitted option or empty selection    | `undefined`, or an empty collection for selections                                                             |
| `ephemeral: true`                                  | `flags: MessageFlags.Ephemeral`                                                                                |
| `guild.members.cache.get(id)`                      | `await guild.members.fetch(id)`                                                                                |
| `(oldMember, newMember) =>`                        | `(member, old) =>`                                                                                             |
| `member.permissions`                               | The same, but `undefined` if the server or roles are unknown. `await member.fetchPermissions()` always answers |
| `member.permissionsIn(channel)`                    | `await member.permissionsIn(channel)`                                                                          |
| `member.roles.highest.comparePositionTo(role) > 0` | `await member.outranks(memberOrRole)`, which also covers the owner                                             |
| `client.user.setUsername(name)`                    | `client.user.edit({ username: name })`                                                                         |
| `guild.members.fetch({ user: [...] })`             | `guild.members.fetch([...])`                                                                                   |
| `guild.requestChannelInfo({ fields })`             | `guild.requestChannelInfo()`, with `Gateway`                                                                   |
| `client.on('raw')`                                 | `client.on(Gateway.Events.Raw)`                                                                                |
| `client.ws.ping`, `client.on('shardDisconnect')`   | `client.gateway.ping`, `client.on(Gateway.Events.ShardDisconnect)`                                             |
| `client.user.setActivity(...)`                     | `client.user.setPresence({ activity })`, with `Gateway`                                                        |
| `message.messageSnapshots.first()`                 | `message.reference`, when `message.forwarded`                                                                  |
| `channel.bulkDelete(n)`                            | `channel.messages.fetch`, then `channel.messages.bulkDelete(messages)`                                         |
| `(oldPresence, newPresence) =>`                    | `(presence, old) =>`                                                                                           |
| `(addedMembers, removedMembers, thread) =>`        | `(thread, added, removed) =>`, as arrays                                                                       |
| Collectors                                         | A listener that matches the `customId`, or @everyone                                                           |

## Related guides

[Gateway relay](https://at.js.org/someone/relay.mdx) · [Voice](https://at.js.org/someone/voice.mdx) · [OAuth2](https://at.js.org/someone/oauth2.mdx) · [Custom plugins](https://at.js.org/someone/custom-plugins.mdx)
