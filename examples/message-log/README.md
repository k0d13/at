# A log of deleted and edited messages

The bot logs edits and deletions in **#message-log**, including the original content and author when available. [index.ts](./src/index.ts) registers a separate @someone listener for each gateway event.

## Run from the repository root

See the [shared setup](../README.md#setting-up) for credentials and build commands. Enable **Message Content Intent** under **Bot** in the developer portal.

```sh
pnpm -C examples/message-log start
```

The destination must be a text channel named `message-log`. Restrict access to the bot and moderators because the log can contain messages from other channels.

## Source guide

| Feature                    | Implementation                                                             |
| -------------------------- | -------------------------------------------------------------------------- |
| Gateway intents            | [`src/index.ts`](./src/index.ts)                                           |
| Message and channel caches | [`src/index.ts`](./src/index.ts)                                           |
| Listener errors            | `Client.Events.Error` in [`src/index.ts`](./src/index.ts)                  |
| Single deletion            | [`src/events/message-delete.ts`](./src/events/message-delete.ts)           |
| Bulk deletion report       | [`src/events/message-delete-bulk.ts`](./src/events/message-delete-bulk.ts) |
| Previous message content   | `old` in [`src/events/message-update.ts`](./src/events/message-update.ts)  |

## Cache limits

Discord omits the original content from deletion and update events. The bot can recover it only for the latest 10,000 messages cached since startup. A restart clears the message cache.

Related guides · [caching](https://at.js.org/someone/caching) and [the gateway](../../packages/someone-gateway).
