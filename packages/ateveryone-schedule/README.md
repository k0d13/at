<p align="center">
  <img src="../../assets/ateveryone.svg" alt="@everyone" height="96" />
</p>

# @ateveryone/schedule

> Tasks for [@everyone](../ateveryone), on a schedule or once at a set time.

A task is a class, like a command. It can run every morning, or whenever someone asked to be reminded, and nothing is forgotten if the bot restarts.

## Install

```sh
pnpm add @ateveryone/schedule ateveryone atsomeone
```

## Usage

```ts
import { DatabaseSync } from 'node:sqlite';
import { Schedule, SqlStore, Task } from '@ateveryone/schedule';
import { App } from 'ateveryone';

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

Then from anywhere, such as a command:

```ts
await Remind.at(tomorrow, { user: interaction.user.id, text }, { id: 'tea' });
await Remind.cancel('tea');
```

- `app.connect()` runs tasks on time. On a host that does not stay on, have it call `app.tick()` every minute instead.
- If a task from `at` throws, it is tried again up to four times, waiting longer each time.
- `SqlStore` is for SQLite and Postgres, and makes its own table. The same one can be the `store` of [`Gateway`](../atsomeone-gateway).

## Documentation

[Tasks](https://at.js.org/everyone/tasks) · [Hosting](https://at.js.org/everyone/hosting) · [API reference](https://at.js.org/everyone/api/schedule) · [@everyone](../ateveryone) · [Example](../../examples/ateveryone-giveaways)
