import { Schedule, SqlStore } from '@ateveryone/schedule';
import { Gateway } from '@atsomeone/gateway';
import { App } from 'ateveryone';
import { Client } from 'atsomeone';
import { GatewayIntentBits } from 'discord-api-types/v10';
import { Draw } from './draw.ts';
import { EndGiveaway } from './end-giveaway.ts';
import { database } from './giveaways.ts';
import { RerollGiveaway } from './reroll-giveaway.ts';
import { StartGiveaway } from './start-giveaway.ts';

const client = new Client({
  env: { token: process.env.DISCORD_TOKEN },
  plugins: [new Gateway({ intents: GatewayIntentBits.Guilds })],
});
client.on(Gateway.Events.Error, console.error);

const app = new App({
  client,
  commands: [StartGiveaway, EndGiveaway, RerollGiveaway],
  plugins: [
    new Schedule({
      tasks: [Draw],
      // Store draw times in the same database so they survive restarts
      store: new SqlStore((sql, ...values) => database.prepare(sql.join('?')).all(...values)),
    }),
  ],
});
await app.register();
await app.connect();
console.log('Ready. Use /giveaway to start a giveaway.');
