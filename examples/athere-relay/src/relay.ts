import { Gateway } from '@athere/gateway';
import { Relay } from '@athere/gateway/relay';
import { Client } from 'athere';
import { GatewayIntentBits } from 'discord-api-types/v10';

const client = new Client({
  env: { token: process.env.DISCORD_TOKEN, relaySecret: process.env.RELAY_SECRET },
  plugins: [
    new Gateway({ intents: GatewayIntentBits.Guilds }),
    // Once the worker is deployed, this is its address
    new Relay({ url: 'http://localhost:8790', events: [Gateway.Events.ChannelCreate] }),
  ],
});

client.on(Gateway.Events.Ready, (user) =>
  console.log(`Relaying for ${user.username}, try making a channel`),
);
client.on(Gateway.Events.Error, console.error);

await client.plugin(Gateway).connect();
