# A gateway bot with no server

Make a text channel, and the bot says **First!** in it. It is the same bot as [`atsomeone-relay`](../atsomeone-relay), but the connection is kept open by a Cloudflare Durable Object, so nothing else has to run. Start in [bot.ts](./src/bot.ts).

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet.

```sh
pnpm -C examples/atsomeone-durable-object start
```

A schedule starts the bot once deployed, but schedules do not run on your machine. So open <http://localhost:8791/cdn-cgi/handler/scheduled> to start it yourself. Once it says it is ready, make a text channel.

## Where to look

| Concern                                     | Where                       |
| ------------------------------------------- | --------------------------- |
| Carrying on after a restart                 | `store`, in `src/bot.ts`    |
| Keeping the object awake                    | `setAlarm`, in `src/bot.ts` |
| Starting it, and only ever one of it        | `src/index.ts`              |
| The schedule, and the object's own settings | `wrangler.jsonc`            |

## Why the alarm comes last

`start` connects before it sets the alarm. If Discord refuses the bot, such as for a wrong token, `connect` throws and no alarm is set. The other way round, it would try again every 30 seconds.

Further reading: [running in a Durable Object](../../website/content/someone/durable-objects.mdx), including what it costs.
