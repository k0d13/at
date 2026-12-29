<p align="center">
  <img src="../../assets/atsomeone.svg" alt="@someone" height="96" />
</p>

# @atsomeone/http

> Interactions and webhook events over HTTP, for [@someone](../atsomeone).

Discord can send a bot its interactions as requests, so it only has to run when someone uses it. This has a plugin for those, and one for webhook events. Both check that a request is signed by Discord, and answer 401 if it is not.

There is no root export, so import the one you need:

- `@atsomeone/http/interactions` has `Interactions`, for commands, buttons, select menus and modals.
- `@atsomeone/http/webhook-events` has `WebhookEvents`, for installs and purchases.

## Install

```sh
pnpm add atsomeone @atsomeone/http
```

Both need `publicKey` in the client's `env`, next to `token`. It is on the front page of your application in the [developer portal](https://discord.com/developers/applications).

## Interactions

```ts
import { Interactions } from '@atsomeone/http/interactions';
import { Client } from 'atsomeone';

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

In the developer portal, set its address as the Interactions Endpoint URL. Discord tries it before saving, so it has to be running.

It needs a `waitUntil` from wherever it runs, which on Workers is `ctx`. See [where it runs](../../website/content/someone/http.mdx) for the others.

## Webhook events

```ts
import { WebhookEvents } from '@atsomeone/http/webhook-events';
import { Client } from 'atsomeone';

const client = new Client({
  env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
  plugins: [new WebhookEvents()],
});

client.on(WebhookEvents.Events.ApplicationAuthorized, (user, guild) => {
  console.log(guild ? `${user} added the bot to ${guild}` : `${user} added the bot`);
});

client.on(WebhookEvents.Events.EntitlementCreate, (entitlement) => console.log(entitlement.id));
```

It has a `handle` like the one above. In the developer portal, set the address under Webhooks and pick the events you want.

Discord repeats an event if a listener throws or takes over three seconds, so expect duplicates.

## Documentation

[Interactions over HTTP](../../website/content/someone/http.mdx) · [Webhook events](../../website/content/someone/webhook-events.mdx) · [API reference](../../website/content/someone/api/http.mdx) · [Example](../../examples/atsomeone-interactions)
