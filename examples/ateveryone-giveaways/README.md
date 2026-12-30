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
| Commands used by right clicking a message   | `src/end-giveaway.ts`, `reroll-giveaway.ts` |
| Doing something as the bot starts           | `src/ready.ts`                              |

## How it ends on time

A task runs every minute at most, and every giveaway ends at a time of its own. So the task looks for those that end before it runs again, and sets a timer for each. It also runs when a giveaway starts, as that one can be shorter than a minute.

The timers are lost when the bot stops, but the giveaways are not. They are in `giveaways.db`, a [SQLite](https://nodejs.org/api/sqlite.html) file that Node can use by itself. The task runs again as the bot starts, and ends any that it missed.

## How two things at once stay right

- **The timer and End giveaway:** the winners are saved before anything is awaited, so whichever is second finds that it has ended.
- **People entering as it ends:** the button looks at the time too, so nobody gets in after it.
- **Many people entering:** updates of a [view](https://at.js.org/everyone/views) happen one at a time, and a newer one replaces any still waiting. So a crowd takes only a few edits, and an old count cannot replace the winners.

Further reading: [views](https://at.js.org/everyone/views), [tasks](https://at.js.org/everyone/tasks) and [events](https://at.js.org/everyone/events).
