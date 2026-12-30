# A log of deleted and edited messages

Delete or edit a message, and the bot posts what it said and who wrote it in **#message-log**, for moderators to look back at. It uses @someone by itself. Start in [index.ts](./src/index.ts), which lists the file that handles each event.

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet. In the developer portal, also turn on **Message Content Intent**, under **Bot**.

```sh
pnpm -C examples/atsomeone-message-log start
```

Once it says it is ready, make a text channel called `message-log` that only moderators and the bot can see. Then send a message somewhere else, edit it, and delete it.

## Where to look

| Concern                            | Where                                     |
| ---------------------------------- | ----------------------------------------- |
| Picking which events Discord sends | `intents`, in `src/index.ts`              |
| Keeping messages and channels      | `cache`, in `src/index.ts`                |
| Listeners that throw               | `Gateway.Events.Error`, in `src/index.ts` |
| What a deleted message was         | `src/message-delete.ts`                   |
| Many deleted at once, in a file    | `src/message-delete-bulk.ts`              |
| What a message said before an edit | `old`, in `src/message-update.ts`         |

## Why a message can be missing

For a deleted message, Discord only sends its id. For an edit, it only sends what it says now. So the bot remembers the latest 10,000 it has seen since it started, and can only log those.

Further reading: [caching](https://at.js.org/someone/caching) and [the gateway](../../packages/atsomeone-gateway).
