<p align="center">
  <img src="../../assets/atsomeone.svg" alt="@someone" height="96" />
</p>

# atsomeone

> A TypeScript client for the Discord API with opt-in caching and typed events.

Fetch a member, send a message or manage roles with a bot token. Add a plugin for incoming events over [HTTP](../someone-http) or the [gateway](../someone-gateway).

- `Client` exposes managers for servers, channels and users.
- Objects such as `Message` and `GuildTextChannel` combine Discord's data with methods like `reply` and `send`.
- [@everyone](../everyone) builds on the same client if you want a class for each command, button and event.

## Install

```sh
pnpm add atsomeone discord-api-types
```

`discord-api-types/v10` provides enums such as `ChannelType`. Event plugins are available as separate imports.

| Plugin                                             | From                             | For                                     |
| -------------------------------------------------- | -------------------------------- | --------------------------------------- |
| [`Interactions`](../someone-http#interactions)     | `@atsomeone/http/interactions`   | Commands, buttons and modals, over HTTP |
| [`WebhookEvents`](../someone-http#webhook-events)  | `@atsomeone/http/webhook-events` | Installs and purchases, over HTTP       |
| [`OAuth2`](../someone-http#logging-in)             | `@atsomeone/http/oauth2`         | Discord sign-in                         |
| [`Gateway`](../someone-gateway)                    | `@atsomeone/gateway`             | Live events over WebSocket              |
| [`RelayedEvents`](https://at.js.org/someone/relay) | `@atsomeone/gateway/relay`       | Gateway events in a serverless bot      |

## Usage

A script that only makes API requests needs no plugins or persistent connection.

```ts
import { Client } from 'atsomeone';

const client = new Client({ token: process.env.DISCORD_TOKEN });

const application = await client.fetchApplication();
const guilds = await client.guilds.fetch();
console.log(`${application.name} is in ${guilds.size} servers`);
```

## Gateway events

With `@atsomeone/gateway` installed, `client.on` registers typed listeners. Reading ordinary message text also requires **Message Content Intent** in the developer portal.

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

Each plugin exposes its own event names, such as `Gateway.Events.MessageCreate`. Listeners for shared events can stay the same when switching plugins.

[Caching](https://at.js.org/someone/caching) is off by default. For endpoints without a dedicated method, `client.api` exposes the underlying Discord API.

## Documentation

- [Quickstart](https://at.js.org/someone/quickstart), [client](https://at.js.org/someone/client) and [events](https://at.js.org/someone/events)
- What you can do: [interactions](https://at.js.org/someone/interactions), [messages](https://at.js.org/someone/messages), [channels](https://at.js.org/someone/channels), [members](https://at.js.org/someone/members), [servers](https://at.js.org/someone/servers), [moderation](https://at.js.org/someone/moderation) and [products](https://at.js.org/someone/products)
- [Caching](https://at.js.org/someone/caching) and [writing a plugin](https://at.js.org/someone/custom-plugins)
- [API reference](https://at.js.org/someone/api/atsomeone)
