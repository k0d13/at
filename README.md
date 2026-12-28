# Bitzer

> A Discord framework, built on the discord.js core packages.

Bitzer has the client, and a class for everything Discord sends. It keeps nothing between events unless asked, so it suits serverless first.

It is named after Bitzer Maloney, a friend of Hairy Maclary.

> [!WARNING]
> It is early. It covers guilds, channels, members, roles, users, messages, emojis, stickers, polls, invites, webhooks, bans, scheduled events, voice states, entitlements, interactions and application commands, and only some of each.

| Package                       | What it does                                       |
| ----------------------------- | -------------------------------------------------- |
| [`bitzer`](./packages/bitzer) | The client, resources, managers and plugin support |

## Using it

The client only speaks REST. Plugins can add events to it.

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
