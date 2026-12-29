<p align="center">
  <img src="../../assets/atsomeone.svg" alt="@someone" height="96" />
</p>

# @atsomeone/gateway

> Gateway events and voice for [@someone](../atsomeone), from a server, a Durable Object or a relay.

Most events, such as messages and new members, only come over the gateway. This is a WebSocket that something has to keep open, which can be any of these:

| Where                   | Use                                                            | Good for                                      |
| ----------------------- | -------------------------------------------------------------- | --------------------------------------------- |
| A server of yours       | [`Gateway`](#usage)                                            | Most bots, and any in a lot of servers        |
| A Durable Object        | [`Gateway`](../../website/content/someone/durable-objects.mdx) | Small bots with no server to run              |
| Beside a serverless bot | [`Relay`](../../website/content/someone/relay.mdx)             | A bot that is serverless but for a few events |

## Install

```sh
pnpm add atsomeone @atsomeone/gateway discord-api-types
```

## Usage

```ts
import { Gateway } from '@atsomeone/gateway';
import { Client } from 'atsomeone';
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

Discord only sends what you ask for in `intents`. `GuildMembers`, `GuildPresences` and `MessageContent` also have to be turned on in the [developer portal](https://discord.com/developers/applications).

Add `client.on(Gateway.Events.Error, console.error)` to hear about listeners that throw. Without it, one that does stops the process.

## Status

```ts
client.setPresence({
  activity: { type: ActivityType.Playing, name: 'with a biscuit' },
});
```

Or give `presence` to the `Gateway`, to have one from the start.

## Voice

Install `@discordjs/voice`, and add `Voice` beside a `Gateway` that has the `GuildVoiceStates` intent:

```ts
import { Voice } from '@atsomeone/gateway/voice';

const client = new Client({
  env: { token: process.env.DISCORD_TOKEN },
  plugins: [new Gateway({ intents: GatewayIntentBits.GuildVoiceStates }), new Voice()],
});

const connection = await channel.join();
```

The connection is from [`@discordjs/voice`](https://discordjs.guide/voice), which plays audio and listens. This does not work on Cloudflare, which has no UDP.

## Documentation

- [The gateway](../../website/content/someone/gateway.mdx), with intents and carrying on after a restart
- [Durable Objects](../../website/content/someone/durable-objects.mdx) and [relaying events](../../website/content/someone/relay.mdx)
- [Voice](../../website/content/someone/voice.mdx), with playing and listening
- [API reference](../../website/content/someone/api/gateway.mdx)
- Examples: [gateway](../../examples/atsomeone-gateway), [relay](../../examples/atsomeone-relay), [Durable Object](../../examples/atsomeone-durable-object), [voice](../../examples/ateveryone-voice)
