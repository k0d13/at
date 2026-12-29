<p align="center">
  <img src="../../assets/athere.svg" alt="@here" height="96" />
</p>

# athere

> A small client for the Discord API, with a class for everything Discord sends.

The core of @here. The client only speaks REST, and gets events from plugins, so the same bot can be serverless or always on. You can use it by itself, or with [`ateveryone`](../ateveryone) for a class for each command and button.

- `Client` sends requests, and has `guilds`, `channels` and `users` to fetch from.
- Structures, such as `Message` and `GuildTextChannel`, have what Discord sent and methods for what you can do with it.
- `Plugin` is how events get in. There is one for [HTTP](../athere-http) and one for [the gateway](../athere-gateway).

## Install

```sh
pnpm add athere discord-api-types
```

`discord-api-types` has the enums, such as `ChannelType`. For events, also add a plugin:

| Plugin                                                  | From                          | For                                     |
| ------------------------------------------------------- | ----------------------------- | --------------------------------------- |
| [`Interactions`](../athere-http#interactions)           | `@athere/http/interactions`   | Commands, buttons and modals, over HTTP |
| [`WebhookEvents`](../athere-http#webhook-events)        | `@athere/http/webhook-events` | Installs and purchases, over HTTP       |
| [`Gateway`](../athere-gateway)                          | `@athere/gateway`             | Everything else, over a WebSocket       |
| [`RelayedEvents`](../../website/content/here/relay.mdx) | `@athere/gateway/relay`       | Gateway events in a serverless bot      |

## Usage

Without a plugin, the client is enough for a script:

```ts
import { Client } from 'athere';

const client = new Client({ env: { token: process.env.DISCORD_TOKEN } });

const application = await client.fetchApplication();
const guilds = await client.fetchGuilds();
console.log(`${application.name} is in ${guilds.size} servers`);
```

With one, listen with `client.on`:

```ts
import { Gateway } from '@athere/gateway';
import { Client } from 'athere';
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

Nothing is cached unless you ask, and anything @here does not cover is on `client.api`.

## Documentation

- [Quickstart](../../website/content/here/quickstart.mdx), then [the client](../../website/content/here/client.mdx) and [events](../../website/content/here/events.mdx)
- What you can do: [interactions](../../website/content/here/interactions.mdx), [messages](../../website/content/here/messages.mdx), [channels](../../website/content/here/channels.mdx), [members](../../website/content/here/members.mdx), [moderation](../../website/content/here/moderation.mdx) and [products](../../website/content/here/products.mdx)
- [Caching](../../website/content/here/caching.mdx) and [writing a plugin](../../website/content/here/plugins.mdx)
- [API reference](../../website/content/here/api/athere.mdx)
