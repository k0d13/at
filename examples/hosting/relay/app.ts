import { Schedule, SqlStore } from '@ateveryone/schedule';
import { RelayedEvents } from '@atsomeone/gateway/relay';
import { Interactions } from '@atsomeone/http/interactions';
import { WebhookEvents } from '@atsomeone/http/webhook-events';
import { App } from 'ateveryone';
import { Client } from 'atsomeone';
import { env } from 'cloudflare:workers';
import { DailyQuestion } from '../bot/daily-question.ts';
import { Installed } from '../bot/installed.ts';
import { Remind, RemindMe } from '../bot/remind.ts';
import { Welcome } from '../bot/welcome.ts';

const { TASKS } = env as unknown as { TASKS: D1Database };

export const app = new App({
  client: () =>
    new Client({
      token: process.env.DISCORD_TOKEN,
      plugins: [
        new Interactions({ publicKey: process.env.DISCORD_PUBLIC_KEY }),
        new WebhookEvents({ publicKey: process.env.DISCORD_PUBLIC_KEY }),
        new RelayedEvents({ secret: process.env.RELAY_SECRET }),
      ],
    }),
  commands: [RemindMe],
  events: [Installed, Welcome],
  plugins: [
    new Schedule({
      tasks: [DailyQuestion, Remind],
      store: new SqlStore(async (sql, ...values) => {
        const { results } = await TASKS.prepare(sql.join('?'))
          .bind(...values)
          .run();
        return results;
      }),
    }),
  ],
});
