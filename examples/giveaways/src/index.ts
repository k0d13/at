import { Schedule, SqlStore } from '@ateveryone/schedule';
import { Gateway } from '@atsomeone/gateway';
import { App } from 'ateveryone';
import { Client } from 'atsomeone';
import { GatewayIntentBits } from 'discord-api-types/v10';
import { EndGiveaway } from './commands/end-giveaway.ts';
import { RerollGiveaway } from './commands/reroll-giveaway.ts';
import { StartGiveaway } from './commands/start-giveaway.ts';
import { Draw } from './draw.ts';
import { database } from './giveaways.ts';

const client = new Client({
  token: process.env.DISCORD_TOKEN,
  plugins: [new Gateway({ token: process.env.DISCORD_TOKEN, intents: GatewayIntentBits.Guilds })],
});
client.on(Client.Events.Error, console.error);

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
