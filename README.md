# Bitzer

> A Discord framework, built on the discord.js core packages.

Bitzer has the client, and a class for everything Discord sends. It keeps nothing between events unless asked, so it suits serverless first.

It is named after Bitzer Maloney, a friend of Hairy Maclary.

> [!WARNING]
> It is early.

| Package                       | What it does                  |
| ----------------------------- | ----------------------------- |
| [`bitzer`](./packages/bitzer) | The client and plugin support |

## Using it

The client only speaks REST. Plugins can add events to it.

## Development

```sh
pnpm install
pnpm build
pnpm check
```

Build first: packages import each other through `dist`.
