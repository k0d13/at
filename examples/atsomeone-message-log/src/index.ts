import { Gateway } from '@atsomeone/gateway';
import { Client } from 'atsomeone';
import { GatewayIntentBits } from 'discord-api-types/v10';
import { onMessageCreate } from './message-create.ts';
import { onMessageDeleteBulk } from './message-delete-bulk.ts';
import { onMessageDelete } from './message-delete.ts';
import { onMessageUpdate } from './message-update.ts';

const client = new Client({
  env: { token: process.env.DISCORD_TOKEN },
  plugins: [
    new Gateway({
      intents:
        GatewayIntentBits.Guilds |
        GatewayIntentBits.GuildMessages |
        GatewayIntentBits.MessageContent,
    }),
  ],
  // Messages to know what a deleted one said, and channels to find the log
  cache: { messages: 10_000, channels: Infinity },
});

client.on(Gateway.Events.Ready, (user) => {
  console.log(`Ready as ${user.username}, make a #message-log channel and delete a message`);
});
client.on(Gateway.Events.MessageCreate, onMessageCreate);
client.on(Gateway.Events.MessageUpdate, onMessageUpdate);
client.on(Gateway.Events.MessageDelete, onMessageDelete);
client.on(Gateway.Events.MessageDeleteBulk, onMessageDeleteBulk);

// Without this, a listener that throws would stop the bot
client.on(Gateway.Events.Error, console.error);

await client.plugin(Gateway).connect();
