import { Gateway } from '@atsomeone/gateway';
import { Relay } from '@atsomeone/gateway/relay';
import { Client } from 'atsomeone';
import { GatewayIntentBits } from 'discord-api-types/v10';

/** Runs somewhere that is always on, and passes events to the serverless bot in worker.ts. */
const client = new Client({
  env: { token: process.env.DISCORD_TOKEN, relaySecret: process.env.RELAY_SECRET },
  plugins: [
    new Gateway({ intents: GatewayIntentBits.GuildMembers }),
    new Relay({ url: process.env.BOT_URL!, events: [Gateway.Events.GuildMemberAdd] }),
  ],
});
client.on(Gateway.Events.Error, console.error);

await client.connect();
