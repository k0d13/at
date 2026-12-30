# A log of deleted and edited messages

Delete or edit a message, and the bot posts what it said and who wrote it in **#message-log**, for moderators to look back at. It uses @someone by itself. Start in [index.ts](./src/index.ts), which says which file hears about what.

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet. In the developer portal, also turn on **Message Content Intent**, under **Bot**.

```sh
pnpm -C examples/atsomeone-message-log start
```

Once it says it is ready, make a text channel called `message-log` that only moderators and the bot can see. Then send a message somewhere else, edit it, and delete it.

## Where to look

| Concern                            | Where                                               |
| ---------------------------------- | --------------------------------------------------- |
| Picking which events Discord sends | `intents`, in `src/index.ts`                        |
| Keeping messages and channels      | `cache`, in `src/index.ts`                          |
| Listeners that throw               | `Gateway.Events.Error`, in `src/index.ts`           |
| What a deleted message was         | `src/message-delete.ts`                             |
| Many deleted at once, in a file    | `src/message-delete-bulk.ts`                        |
| What a message said before an edit | `src/message-create.ts` and `src/message-update.ts` |

## Why a message can be missing

Discord only says which message was deleted, not what was in it. So the bot remembers the latest 10,000 it has seen since it started, and for any other there is nothing to log. That is what `message.complete()` checks.

For an edit, Discord only sends what it says now, and the cache takes that on too. So [message-create.ts](./src/message-create.ts) keeps the text by itself, to have both.

Discord does not say who deleted a message either. A moderator who deletes one of someone else's is in the audit log of the server.

Further reading: [caching](https://at.js.org/someone/caching) and [the gateway](../../packages/atsomeone-gateway).
