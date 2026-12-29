# First in every new channel

Make a text channel, and the bot says **First!** in it. Each event has a class, as commands do. Start with [first.ts](./src/first.ts).

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet.

```sh
pnpm -C examples/ateveryone-events start
```

Once it says it is ready, make a text channel.

## Where to look

| Concern                              | Where                            |
| ------------------------------------ | -------------------------------- |
| An event class, and what it is given | `src/first.ts`                   |
| Knowing when the bot is ready        | `src/ready.ts`                   |
| Sharing one client with an app       | `client`, in `src/index.ts`      |
| Connecting to the gateway            | `app.start()`, in `src/index.ts` |

## Why `name` is `readonly`

It lets TypeScript see exactly which event it is, so `Event.Args<First>` knows that `run` is given a channel. Without it, the name is only a string.

Further reading: [events](../../website/content/everyone/events.mdx). To use the same classes in a serverless bot, see [relaying events](../../website/content/someone/relay.mdx).
