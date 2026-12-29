<p align="center">
  <img src="../../assets/atsomeone.svg" alt="@someone" height="96" />
</p>

# atsomeone

> A small client for the Discord API, with a class for everything Discord sends.

The core of @someone. The client only speaks REST, and gets events from plugins, so the same bot can be serverless or always on. You can use it by itself, or with [`ateveryone`](../ateveryone) for a class for each command and button.

- `Client` sends requests, and has `guilds`, `channels` and `users` to fetch from.
- Structures, such as `Message` and `GuildTextChannel`, have what Discord sent and methods for what you can do with it.
- `Plugin` is how events get in. There is one for [HTTP](../atsomeone-http) and one for [the gateway](../atsomeone-gateway).

## Install

```sh
pnpm add atsomeone discord-api-types
```

`discord-api-types` has the enums, such as `ChannelType`. For events, also add a plugin:

| Plugin                                                     | From                             | For                                     |
| ---------------------------------------------------------- | -------------------------------- | --------------------------------------- |
| [`Interactions`](../atsomeone-http#interactions)           | `@atsomeone/http/interactions`   | Commands, buttons and modals, over HTTP |
| [`WebhookEvents`](../atsomeone-http#webhook-events)        | `@atsomeone/http/webhook-events` | Installs and purchases, over HTTP       |
| [`OAuth2`](../atsomeone-http#logging-in)                   | `@atsomeone/http/oauth2`         | People logging in with Discord          |
| [`Gateway`](../atsomeone-gateway)                          | `@atsomeone/gateway`             | Everything else, over a WebSocket       |
| [`RelayedEvents`](../../website/content/someone/relay.mdx) | `@atsomeone/gateway/relay`       | Gateway events in a serverless bot      |

## Usage

Without a plugin, the client is enough for a script:

```ts
import { Client } from 'atsomeone';

const client = new Client({ env: { token: process.env.DISCORD_TOKEN } });

const application = await client.fetchApplication();
const guilds = await client.fetchGuilds();
console.log(`${application.name} is in ${guilds.size} servers`);
```

With one, listen with `client.on`:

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

Events reach `client.on` the same way wherever they come from, so a listener does not care which plugin is behind it. Each plugin has the names of its own, such as `Gateway.Events`.

Nothing is cached unless you ask, and anything @someone does not cover is on `client.api`.

## Documentation

- [Quickstart](../../website/content/someone/quickstart.mdx), then [the client](../../website/content/someone/client.mdx) and [events](../../website/content/someone/events.mdx)
- What you can do: [interactions](../../website/content/someone/interactions.mdx), [messages](../../website/content/someone/messages.mdx), [channels](../../website/content/someone/channels.mdx), [members](../../website/content/someone/members.mdx), [servers](../../website/content/someone/servers.mdx), [moderation](../../website/content/someone/moderation.mdx) and [products](../../website/content/someone/products.mdx)
- [Caching](../../website/content/someone/caching.mdx) and [writing a plugin](../../website/content/someone/custom-plugins.mdx)
- [API reference](../../website/content/someone/api/atsomeone.mdx)
