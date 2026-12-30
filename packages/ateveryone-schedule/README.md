<p align="center">
  <img src="../../assets/ateveryone.svg" alt="@everyone" height="96" />
</p>

# @ateveryone/schedule

> Recurring and one-time tasks for [@everyone](../ateveryone).

Use a cron expression for a daily post or `Task.at` for a reminder at a specific time. A persistent store keeps pending reminders across restarts.

## Install

```sh
pnpm add @ateveryone/schedule ateveryone atsomeone
```

## Usage

The `Schedule` plugin registers both task classes on the app. `DailyQuestion` posts at 09:00 UTC. `Remind` receives a user ID and message when a command schedules a reminder.

```ts
import { DatabaseSync } from 'node:sqlite';
import { Schedule, SqlStore, Task } from '@ateveryone/schedule';
import { App } from 'ateveryone';
import { TextChannel } from 'atsomeone';

class DailyQuestion extends Task {
  id = 'daily-question';
  override schedule = '0 9 * * *'; // Cron, in UTC

  async run() {
    const channel = await this.client.channels.fetch(channelId);
    if (channel instanceof TextChannel) await channel.send('What are you reading?');
  }
}

class Remind extends Task {
  id = 'remind';
  override state = { user: String, text: String };

  async run({ user, text }: Task.State<Remind>) {
    const someone = await this.client.users.fetch(user);
    await someone.send(text);
  }
}

const database = new DatabaseSync('bot.db');
const store = new SqlStore((sql, ...values) => database.prepare(sql.join('?')).all(...values));

const app = new App({
  client,
  commands: [RemindMe],
  plugins: [new Schedule({ tasks: [DailyQuestion, Remind], store })],
});
await app.connect();
```

## One-time tasks

The optional ID identifies a pending run within the task. Reusing it replaces the time and state. A command can also cancel the run by ID.

```ts
const id = `tea-${interaction.user.id}`;
await Remind.at(tomorrow, { user: interaction.user.id, text }, { id });

// In the cancellation handler
await Remind.cancel(id);
```

## Scheduling and storage

- On a long-running host, `app.connect()` starts the scheduler. Without a store, pending runs live in memory.
- On a serverless host, a timer calls `app.tick(context)` every minute. A persistent store is required.
- `SqlStore` creates its own table in SQLite or PostgreSQL. The same bot's [gateway](../atsomeone-gateway) can share the store.

## Documentation

[Tasks](https://at.js.org/everyone/tasks) · [Hosting](https://at.js.org/everyone/hosting) · [API reference](https://at.js.org/everyone/api/schedule) · [@everyone](../ateveryone) · [Example](../../examples/ateveryone-giveaways)
