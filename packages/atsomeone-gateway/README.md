<p align="center">
  <img src="../../assets/atsomeone.svg" alt="@someone" height="96" />
</p>

# @atsomeone/gateway

> Gateway events and voice for [@someone](../atsomeone), from a server, a Durable Object or a relay.

Most events, such as messages and new members, only come over the gateway. This is a WebSocket that something has to keep open, which can be any of these:

| Where                   | Use                                                    | Good for                                      |
| ----------------------- | ------------------------------------------------------ | --------------------------------------------- |
| A server of yours       | [`Gateway`](#usage)                                    | Most bots, and any in a lot of servers        |
| A Durable Object        | [`Gateway`](https://at.js.org/someone/durable-objects) | Small bots with no server to run              |
| Beside a serverless bot | [`Relay`](https://at.js.org/someone/relay)             | A bot that is serverless but for a few events |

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

await client.connect();
```

`connect()` resolves once the bot is ready, and throws if Discord refuses it, such as for a wrong token.

Discord only sends what you ask for in `intents`. `GuildMembers`, `GuildPresences` and `MessageContent` also have to be turned on in the [developer portal](https://discord.com/developers/applications).

Add `client.on(Gateway.Events.Error, console.error)` to log errors from listeners. Without it, a listener that throws stops the process.

## Documentation

- [Gateway](https://at.js.org/someone/gateway), with intents and carrying on after a restart
- [Durable Objects](https://at.js.org/someone/durable-objects) and [relaying events](https://at.js.org/someone/relay)
- [Voice](https://at.js.org/someone/voice), with playing and listening
- [API reference](https://at.js.org/someone/api/gateway)
- Examples: [message log](../../examples/atsomeone-message-log), [music](../../examples/ateveryone-music)
