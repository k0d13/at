import { Gateway } from '@atsomeone/gateway';
import { Relay } from '@atsomeone/gateway/relay';
import { Client } from 'atsomeone';
import { GatewayIntentBits } from 'discord-api-types/v10';

/** Forwards gateway events from a persistent process to the serverless bot in worker.ts. */
const client = new Client({
  token: process.env.DISCORD_TOKEN,
  plugins: [
    new Gateway({ token: process.env.DISCORD_TOKEN, intents: GatewayIntentBits.GuildMembers }),
    new Relay({
      url: process.env.BOT_URL!,
      secret: process.env.RELAY_SECRET,
      events: [Gateway.Events.GuildMemberAdd],
    }),
  ],
});
client.on(Client.Events.Error, console.error);

await client.connect();
