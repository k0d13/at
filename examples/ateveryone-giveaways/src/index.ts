import { Gateway } from '@atsomeone/gateway';
import { App } from 'ateveryone';
import { Client } from 'atsomeone';
import { GatewayIntentBits } from 'discord-api-types/v10';
import { Draw } from './draw.ts';
import { EndGiveaway } from './end-giveaway.ts';
import { Ready } from './ready.ts';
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
  events: [Ready],
  tasks: [Draw],
});
await app.register();
await app.start();
