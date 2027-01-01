<p align="center">
  <img src="../../assets/atsomeone.svg" alt="@someone" height="96" />
</p>

# @atsomeone/gateway

> Live Discord events, voice connections and event forwarding for [@someone](../someone).

The gateway keeps a WebSocket connection open for events such as messages and member joins. A relay can forward selected events to a serverless bot while a separate process maintains the connection.

| Host                                   | Plugin                                                 | Best fit                                              |
| -------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------- |
| Long-running process                   | [`Gateway`](#usage)                                    | Bots that need a live cache, voice or multiple shards |
| Cloudflare Durable Object              | [`Gateway`](https://at.js.org/someone/durable-objects) | Small bots hosted on Cloudflare                       |
| Long-running process and HTTP endpoint | [`Relay`](https://at.js.org/someone/relay)             | Serverless handlers for selected gateway events       |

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
  token: process.env.DISCORD_TOKEN,
  plugins: [
    new Gateway({
      token: process.env.DISCORD_TOKEN,
      intents: GatewayIntentBits.GuildMessages | GatewayIntentBits.MessageContent,
    }),
  ],
});

client.on(Client.Events.Error, console.error);
client.on(Gateway.Events.MessageCreate, (message) => {
  console.log(`${message.author.displayName}: ${message.content}`);
});

await client.connect();
```

`client.connect()` resolves when the bot is ready. It rejects if Discord refuses the connection, for example because the token is invalid.

Intents select which events and data Discord sends. `GuildMembers`, `GuildPresences` and `MessageContent` also require access in the [developer portal](https://discord.com/developers/applications).

`Client.Events.Error` receives listener and connection failures. An unhandled error can stop the process. [Voice](https://at.js.org/someone/voice) additionally requires a host with UDP support.

## Documentation

- [Gateway intents and session recovery](https://at.js.org/someone/gateway)
- [Durable Objects](https://at.js.org/someone/durable-objects) and [relaying events](https://at.js.org/someone/relay)
- [Voice playback and reception](https://at.js.org/someone/voice)
- [API reference](https://at.js.org/someone/api/gateway)
- Examples: [message log](../../examples/message-log), [music](../../examples/music)
