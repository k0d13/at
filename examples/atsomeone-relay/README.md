# A serverless bot that hears about new channels

Make a text channel, and the bot says **First!** in it. Discord only sends this over the gateway, so [relay.ts](./src/relay.ts) keeps a connection open and passes the event to [worker.ts](./src/worker.ts), which has all of the bot's own code.

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet.

```sh
pnpm -C examples/atsomeone-relay start
```

This starts both. Once the relay says it is ready, make a text channel.

## Where to look

| Concern                                     | Where                             |
| ------------------------------------------- | --------------------------------- |
| Picking which events to send, and where     | `new Relay()`, in `src/relay.ts`  |
| Hearing about events that could not be sent | `Events.Error`, in `src/relay.ts` |
| Receiving them                              | `src/worker.ts`                   |
| The secret that both share                  | `relaySecret`, in each client     |

## Deploying it

The worker goes on Cloudflare, and the relay on anything that is always on. Set the relay's `url` to the address of the worker, and give both the same `RELAY_SECRET`. After that you can deploy the worker as often as you like, and the relay stays connected.

Further reading: [relaying events](../../website/content/someone/relay.mdx), including what happens when one cannot be sent.
