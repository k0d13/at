# A bot that remembers what channels were called

Rename a text channel, and the bot says in it what the name used to be. Discord only says what the name is now, so this needs a cache. It is all in [index.ts](./src/index.ts).

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet.

```sh
pnpm -C examples/atsomeone-gateway start
```

Once it says it is ready, rename a text channel that the bot can see.

## Where to look

| Concern                                       | Where in `src/index.ts`    |
| --------------------------------------------- | -------------------------- |
| Picking which events Discord sends            | `intents`                  |
| Keeping servers and channels                  | `cache`                    |
| How something was before an update            | `old`, in `ChannelUpdate`  |
| Telling a server just joined from one loading | `joined`, in `GuildCreate` |
| Listeners that throw                          | `Gateway.Events.Error`     |

## Why `old` can be missing

It is only there if the channel was cached. The gateway fills the cache as it connects, so a channel can only be missing for a moment at the start, or if a limit is lower than how many there are. Here both limits are `Infinity`.

Further reading: [caching](../../website/content/someone/caching.mdx) and [the gateway](../../packages/atsomeone-gateway).
