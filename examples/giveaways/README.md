# A giveaway bot

`/giveaway` opens a timed draw. The message shows the current entry count and announces the winners when the [draw task](./src/draw.ts) runs.

| Use                        | For                                            |
| -------------------------- | ---------------------------------------------- |
| `/giveaway`                | Set a prize, duration and up to 20 winners     |
| **Enter**                  | Join the draw or withdraw an existing entry    |
| **Apps > End giveaway**    | Draw winners immediately from the message menu |
| **Apps > Reroll giveaway** | Pick new winners from the message menu         |

Commands are visible by default to members with **Manage Server**. Server admins can change visibility under **Integrations**.

## Run from the repository root

See the [shared setup](../README.md#setting-up) for credentials and build commands. The bot needs **View Channel** and **Send Messages** in the giveaway channel.

```sh
pnpm -C examples/giveaways start
```

The bot registers its commands at startup. Leave **Interactions Endpoint URL** empty so Discord delivers interactions over the gateway.

A `30s` duration works well for a test draw.

## Source guide

| Feature                        | Implementation                                                                                                                           |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Scheduled draw                 | [`src/draw.ts`](./src/draw.ts)                                                                                                           |
| Message layout and entry count | [`src/actions/card.ts`](./src/actions/card.ts)                                                                                           |
| Entries and withdrawals        | [`src/actions/enter.ts`](./src/actions/enter.ts)                                                                                         |
| Giveaway records               | [`src/giveaways.ts`](./src/giveaways.ts)                                                                                                 |
| Scheduler and storage          | [`src/index.ts`](./src/index.ts)                                                                                                         |
| Message commands               | [`src/commands/end-giveaway.ts`](./src/commands/end-giveaway.ts), [`src/commands/reroll-giveaway.ts`](./src/commands/reroll-giveaway.ts) |

## Scheduling and recovery

Each new giveaway calls `Draw.at` with its closing time. The `Schedule` plugin saves that time and runs `Draw` when the giveaway ends.

The scheduler and giveaway records share `giveaways.db`, a [SQLite](https://nodejs.org/api/sqlite.html) file managed by Node. After a restart, the scheduler runs any overdue draws.

Related guides · [views](https://at.js.org/everyone/views) and [tasks](https://at.js.org/everyone/tasks).
