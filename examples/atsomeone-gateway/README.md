# A bot that remembers who wrote deleted messages

Delete a message, and the bot says who wrote it. Discord only says which message was deleted, so this needs a cache. It is all in [index.ts](./src/index.ts).

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet.

```sh
pnpm -C examples/atsomeone-gateway start
```

Once it says it is ready, send a message in a channel that the bot can see and send in, then delete it.

## Where to look

| Concern                                       | Where in `src/index.ts`    |
| --------------------------------------------- | -------------------------- |
| Picking which events Discord sends            | `intents`                  |
| Keeping messages                              | `cache`                    |
| What a deleted message was                    | `MessageDelete`            |
| Telling a server just joined from one loading | `joined`, in `GuildCreate` |
| Listeners that throw                          | `Gateway.Events.Error`     |

## Why a message can be missing

The bot only knows messages sent since it started, and keeps the latest 1,000. For any other, the event only has an id, which is what `message.complete()` checks.

Further reading: [caching](../../website/content/someone/caching.mdx) and [the gateway](../../packages/atsomeone-gateway).
