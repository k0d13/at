import { Gateway } from '@bitzer/gateway';
import { Client } from 'bitzer';
import { GatewayIntentBits } from 'discord-api-types/v10';
import { App } from 'maclary';
import { First } from './first.ts';
import { Ready } from './ready.ts';

const client = new Client({
  env: { token: process.env.DISCORD_TOKEN },
  plugins: [new Gateway({ intents: GatewayIntentBits.Guilds })],
});
client.on(Gateway.Events.Error, console.error);

const app = new App({ client, commands: [], events: [First, Ready] });
await app.start();
