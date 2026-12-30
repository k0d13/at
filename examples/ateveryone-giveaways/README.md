# A giveaway bot

Use `/giveaway` with a prize and a duration, and people can press **Enter** until it ends. The message counts who entered, then shows who won, and the bot pings them. Start with [draw.ts](./src/draw.ts).

| Use                                     | For                                 |
| --------------------------------------- | ----------------------------------- |
| `/giveaway`                             | Starting one, with up to 20 winners |
| **Enter**                               | Entering, or leaving again          |
| **Apps > End giveaway** on a message    | Picking the winners now             |
| **Apps > Reroll giveaway** on a message | Picking other winners               |

Only people who can manage the server see the commands, until you change that in the server's settings under **Integrations**.

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet. The bot has to be able to view the channel and send messages in it.

```sh
pnpm -C examples/ateveryone-giveaways start
```

It tells Discord about its commands as it starts. If the application has an Interactions Endpoint URL from another example, clear it in the developer portal, or this one hears of no commands.

Then try `/giveaway` for `30s`, and press the button.

## Where to look

| Concern                                     | Where                                       |
| ------------------------------------------- | ------------------------------------------- |
| Ending each one on time                     | `src/draw.ts`                               |
| What a giveaway looks like, and updating it | `src/card.ts`                               |
| Keeping them in a database                  | `src/giveaways.ts`                          |
| Keeping when each one ends                  | `src/index.ts`                              |
| Commands used by right clicking a message   | `src/end-giveaway.ts`, `reroll-giveaway.ts` |

## How it ends on time

Starting a giveaway gives the `Draw` task a time, with `Draw.at`. The `Schedule` in `src/index.ts` keeps it in its `store`, and runs the task when it comes.

Both the times and the giveaways are in `giveaways.db`, a [SQLite](https://nodejs.org/api/sqlite.html) file that Node can use by itself. So nothing is lost when the bot stops, and any that should have ended by then do as it starts.

## How two things at once stay right

- **End giveaway, just as it ends anyway:** the command only moves the time to now. If the task does run twice, the second finds the same winners, and Discord ignores its message as it has the same `nonce`.
- **Discord being down as it ends:** the task throws, so it is tried again a little later. The winners are kept from the first time.
- **People entering as it ends:** the button looks at the time too, so nobody gets in after it.
- **Many people entering:** updates of a [view](https://at.js.org/everyone/views) happen one at a time, and a newer one replaces any still waiting. So a crowd takes only a few edits, and an old count cannot replace the winners.

Further reading: [views](https://at.js.org/everyone/views) and [tasks](https://at.js.org/everyone/tasks).
