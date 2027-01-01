import { Schedule, SqlStore } from '@ateveryone/schedule';
import { Gateway } from '@atsomeone/gateway';
import { App } from 'ateveryone';
import { Client } from 'atsomeone';
import { DurableObject } from 'cloudflare:workers';
import { GatewayIntentBits } from 'discord-api-types/v10';
import { DailyQuestion } from '../bot/daily-question.ts';
import { Remind, RemindMe } from '../bot/remind.ts';
import { Welcome } from '../bot/welcome.ts';

/** Hosts the gateway connection and scheduler in a single Durable Object. */
export class Bot extends DurableObject {
  readonly #store = new SqlStore((sql, ...values) =>
    this.ctx.storage.sql.exec(sql.join('?'), ...values).toArray(),
  );

  readonly #app = new App({
    client: new Client({
      token: process.env.DISCORD_TOKEN,
      plugins: [
        new Gateway({
          token: process.env.DISCORD_TOKEN,
          intents: GatewayIntentBits.Guilds | GatewayIntentBits.GuildMembers,
          // Persist the gateway session so the bot can resume after a restart
          store: this.#store,
        }),
      ],
    }),
    commands: [RemindMe],
    events: [Welcome],
    plugins: [new Schedule({ tasks: [DailyQuestion, Remind], store: this.#store })],
  });

  async start() {
    // Start both the gateway and the scheduler
    await this.#app.connect();
    // Keep the Durable Object active so it can maintain the gateway connection
    await this.ctx.storage.setAlarm(Date.now() + 30_000);
  }

  override async alarm() {
    await this.start();
  }
}

export default {
  async scheduled(_controller: unknown, env: { BOT: DurableObjectNamespace<Bot> }) {
    await env.BOT.getByName('bot').start();
  },
};
