# Bitzer

> A Discord framework, built on the discord.js core packages.

Bitzer has the client, and a class for everything Discord sends. It keeps nothing between events unless asked, so it suits serverless first.

It is named after Bitzer Maloney, a friend of Hairy Maclary.

> [!WARNING]
> It is early. It covers guilds, channels, members, roles, users, messages, emojis, stickers, polls, invites, webhooks, bans, scheduled events, voice states, entitlements, interactions and application commands, and only some of each.

| Package                                  | What it does                                       |
| ---------------------------------------- | -------------------------------------------------- |
| [`bitzer`](./packages/bitzer)            | The client, resources, managers and plugin support |
| [`@bitzer/http`](./packages/bitzer-http) | Receives interactions and webhook events over HTTP |

There is [an example for each big feature](./examples).

## Using it

The client only speaks REST. It gets events from plugins, such as over HTTP.

### Events

Events reach `client.on` the same way wherever they come from, so a listener does not care which plugin is behind it.

#### Serverless

```ts
import { Interactions } from '@bitzer/http/interactions';
import { Client } from 'bitzer';

export default {
  fetch(request, env, ctx) {
    const client = new Client({
      env: { token: env.DISCORD_TOKEN, publicKey: env.DISCORD_PUBLIC_KEY },
      plugins: [new Interactions()],
    });

    client.on('interactionCreate', async (interaction) => {
      if (interaction.isCommand()) await interaction.reply(`Hi ${interaction.user}`);
    });

    return client.plugin(Interactions).handle(request, ctx);
  },
};
```

On Cloudflare Workers, create the client inside `fetch` as above. Requests there cannot wait on each other, so sharing one client loses calls that queue behind another request's. Elsewhere one client can be shared.

`handle` needs a `waitUntil` for work that carries on after the response: `ctx` on Workers, `{ waitUntil }` from `@vercel/functions` on Vercel, or on a server your own, such as `(work) => work.catch(console.error)`.

`WebhookEvents`, from `@bitzer/http/webhook-events`, is used the same way, on its own URL. Discord repeats an event if a listener throws or takes over three seconds, so expect duplicates.

### Reaching the client

Everything Bitzer gives you has the `client` it came from, so there is no need to keep one around:

```ts
const channel = await interaction.client.channels.fetch(channelId);
```

### Payloads

Anything you send is in camel case, and any part of it can be a builder from `@discordjs/builders`. `client.api` is there for what Bitzer does not cover, and takes Discord's own names.

```ts
await interaction.reply({
  embeds: [{ title: 'Hi', footer: { text: 'Bitzer', iconUrl } }],
  components: [new ActionRowBuilder<ButtonBuilder>().addComponents(button)],
  flags: MessageFlags.Ephemeral,
});

const application = await client.fetchApplication();
await application.commands.create(new SlashCommandBuilder().setName('hi').setDescription('Say hi'));
```

### Images

Anything with an image has a method for its URL, which is undefined if there is no image. `displayAvatarUrl` always gives one, as Discord has its own for people without:

```ts
guild.iconUrl({ size: 256 });
user.displayAvatarUrl({ extension: 'png' });
```

## Development

```sh
pnpm install
pnpm build
pnpm check
```

Build first: packages import each other through `dist`.
