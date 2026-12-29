# One cookie every 30 seconds

Use `/cookie` twice, and the second time the bot says when you can have another. @everyone has no cooldowns of its own, as a middleware for them is short. [cooldown.ts](./src/cooldown.ts) is there to copy into your bot.

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet.

```sh
pnpm -C examples/ateveryone-cooldowns register   # tell Discord about the commands
pnpm -C examples/ateveryone-cooldowns start      # prints a temporary public address
```

In the developer portal, set that address as the Interactions Endpoint URL. It is a new one each time you start.

Then try `/cookie`, twice.

## Where to look

| Concern                                  | Where                              |
| ---------------------------------------- | ---------------------------------- |
| Stopping a command from running          | Returning without `next`, in `run` |
| Knowing which command or action was used | `target`, in `run`                 |
| A middleware that takes a setting        | `Cooldown.with`                    |
| Using it                                 | `middlewares`, in `src/cookie.ts`  |

## Before you deploy it

The cooldowns are in a `Map`, which is enough on your machine. Once deployed, a worker can be in many places at once and be restarted at any time, so keep them somewhere shared, such as Redis. On a single server that is always on, the `Map` is fine, though it never forgets anyone.

List a cooldown after any middleware that can say no, or being refused starts it.

Further reading: [middlewares](../../website/content/everyone/middlewares.mdx).
