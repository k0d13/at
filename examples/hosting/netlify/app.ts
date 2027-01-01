import { Schedule, SqlStore } from '@ateveryone/schedule';
import { Interactions } from '@atsomeone/http/interactions';
import { WebhookEvents } from '@atsomeone/http/webhook-events';
import { App } from 'ateveryone';
import { Client } from 'atsomeone';
import postgres from 'postgres';
import { DailyQuestion } from '../bot/daily-question.ts';
import { Installed } from '../bot/installed.ts';
import { Remind, RemindMe } from '../bot/remind.ts';

export const app = new App({
  client: () =>
    new Client({
      token: process.env.DISCORD_TOKEN,
      plugins: [
        new Interactions({ publicKey: process.env.DISCORD_PUBLIC_KEY }),
        new WebhookEvents({ publicKey: process.env.DISCORD_PUBLIC_KEY }),
      ],
    }),
  commands: [RemindMe],
  events: [Installed],
  plugins: [
    new Schedule({
      tasks: [DailyQuestion, Remind],
      store: new SqlStore(postgres(process.env.DATABASE_URL!)),
    }),
  ],
});
