import { Schedule, SqlStore } from '@ateveryone/schedule';
import { Gateway } from '@atsomeone/gateway';
import { App } from 'ateveryone';
import { Client } from 'atsomeone';
import { DurableObject } from 'cloudflare:workers';
import { GatewayIntentBits } from 'discord-api-types/v10';
import { DailyQuestion } from '../bot/daily-question.ts';
import { Remind, RemindMe } from '../bot/remind.ts';
import { Welcome } from '../bot/welcome.ts';

/** The whole bot, in one object that never sleeps. */
export class Bot extends DurableObject {
  readonly #store = new SqlStore((sql, ...values) =>
    this.ctx.storage.sql.exec(sql.join('?'), ...values).toArray(),
  );

  readonly #app = new App({
    client: new Client({
      env: { token: process.env.DISCORD_TOKEN },
      plugins: [
        new Gateway({
          intents: GatewayIntentBits.Guilds | GatewayIntentBits.GuildMembers,
          // Carries on from the last event after a restart
          store: this.#store,
        }),
      ],
    }),
    commands: [RemindMe],
    events: [Welcome],
    plugins: [new Schedule({ tasks: [DailyQuestion, Remind], store: this.#store })],
  });

  async start() {
    // Both the gateway and the schedule
    await this.#app.connect();
    // An object that nothing calls is shut down after a minute or two, so this keeps it going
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
