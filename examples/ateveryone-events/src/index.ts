import { Gateway } from '@atsomeone/gateway';
import { App } from 'ateveryone';
import { Client } from 'atsomeone';
import { GatewayIntentBits } from 'discord-api-types/v10';
import { First } from './first.ts';
import { Ready } from './ready.ts';

const client = new Client({
  env: { token: process.env.DISCORD_TOKEN },
  plugins: [new Gateway({ intents: GatewayIntentBits.Guilds })],
});
client.on(Gateway.Events.Error, console.error);

const app = new App({ client, commands: [], events: [First, Ready] });
await app.start();
