<p align="center">
  <img src="../../assets/atsomeone.svg" alt="@someone" height="96" />
</p>

# @atsomeone/http

> HTTP interactions, webhook events and Discord sign-in for [@someone](../someone).

Run a Discord bot on demand without a gateway connection. `client.handle(request, ctx)` routes each request to the matching plugin, so all three can share an endpoint.

| Plugin          | Import path                      | Handles                                           |
| --------------- | -------------------------------- | ------------------------------------------------- |
| `Interactions`  | `@atsomeone/http/interactions`   | Commands, buttons, menus, modals and autocomplete |
| `WebhookEvents` | `@atsomeone/http/webhook-events` | App installations and purchases                   |
| `OAuth2`        | `@atsomeone/http/oauth2`         | Discord sign-in and authorisation                 |

## Install

```sh
pnpm add atsomeone @atsomeone/http discord-api-types
```

`Interactions` and `WebhookEvents` verify requests with `env.publicKey` from **General Information** in the [developer portal](https://discord.com/developers/applications). Invalid signatures, and those over 15 minutes old, receive HTTP 401. `OAuth2` uses `env.clientId` and `env.clientSecret`.

## Interactions

```ts
import { Interactions } from '@atsomeone/http/interactions';
import { Client, type Plugin } from 'atsomeone';

export default {
  fetch(request: Request, _env: unknown, ctx: Plugin.RequestContext) {
    const client = new Client({
      env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
      plugins: [new Interactions()],
    });

    client.on(Interactions.Events.InteractionCreate, async (interaction) => {
      if (interaction.isCommand()) await interaction.reply(`Hi ${interaction.user}`);
    });

    return client.handle(request, ctx);
  },
};
```

Discord verifies the **Interactions Endpoint URL** before saving it, so the handler must be running during verification.

On Cloudflare Workers, each request gets a fresh client. `ctx.waitUntil` keeps background work running after the response. Other hosts supply [their own request context](https://at.js.org/someone/http-interactions#where-it-runs).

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

The **Webhooks** settings in the developer portal control the delivery URL and event subscriptions.

Discord can redeliver events if a listener throws or takes longer than three seconds. Handlers should tolerate duplicates.

## Logging in

```ts
import { OAuth2 } from '@atsomeone/http/oauth2';
import { Client } from 'atsomeone';
import { OAuth2Scopes } from 'discord-api-types/v10';

const client = new Client({
  env: {
    token: process.env.DISCORD_TOKEN,
    clientId: process.env.DISCORD_CLIENT_ID,
    clientSecret: process.env.DISCORD_CLIENT_SECRET,
  },
  plugins: [new OAuth2({ scopes: [OAuth2Scopes.RoleConnectionsWrite] })],
});

client.on(OAuth2.Events.Authorize, async (user, authorization) => {
  await db.set(user.id, authorization.toJSON());
});
```

The sign-in URL also receives the callback from Discord. Register that URL under **OAuth2 > Redirects**. The saved authorisation contains user credentials and requires secure storage.

## Documentation

[HTTP interactions](https://at.js.org/someone/http-interactions) · [Webhook events](https://at.js.org/someone/webhook-events) · [OAuth2](https://at.js.org/someone/oauth2) · [Linked roles](https://at.js.org/someone/linked-roles) · [API reference](https://at.js.org/someone/api/http) · [Example](../../examples/suggestions)
