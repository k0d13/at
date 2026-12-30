import { DatabaseSync } from 'node:sqlite';
import { Schedule, SqlStore } from '@ateveryone/schedule';
import { Gateway } from '@atsomeone/gateway';
import { App } from 'ateveryone';
import { Client } from 'atsomeone';
import { GatewayIntentBits } from 'discord-api-types/v10';
import { DailyQuestion } from '../bot/daily-question.ts';
import { Remind, RemindMe } from '../bot/remind.ts';
import { Welcome } from '../bot/welcome.ts';

const database = new DatabaseSync(`${import.meta.dirname}/../tasks.db`);
const store = new SqlStore((sql, ...values) => database.prepare(sql.join('?')).all(...values));

const client = new Client({
  env: { token: process.env.DISCORD_TOKEN },
  plugins: [
    // Persist the gateway session so the bot can resume after a restart
    new Gateway({ intents: GatewayIntentBits.Guilds | GatewayIntentBits.GuildMembers, store }),
  ],
});
client.on(Gateway.Events.Error, console.error);

const app = new App({
  client,
  commands: [RemindMe],
  events: [Welcome],
  plugins: [new Schedule({ tasks: [DailyQuestion, Remind], store })],
});

// Start both the gateway and the scheduler
await app.connect();
