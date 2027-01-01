import { Gateway } from '@atsomeone/gateway';
import { Client } from 'atsomeone';
import { GatewayIntentBits } from 'discord-api-types/v10';
import { onMessageDeleteBulk } from './events/message-delete-bulk.ts';
import { onMessageDelete } from './events/message-delete.ts';
import { onMessageUpdate } from './events/message-update.ts';

const client = new Client({
  token: process.env.DISCORD_TOKEN,
  plugins: [
    new Gateway({
      token: process.env.DISCORD_TOKEN,
      intents:
        GatewayIntentBits.Guilds |
        GatewayIntentBits.GuildMessages |
        GatewayIntentBits.MessageContent,
    }),
  ],
  // Cache messages for the original text and channels to locate the log
  cache: { messages: 10_000, channels: Infinity },
});

client.on(Gateway.Events.Ready, (user) => {
  console.log(`Ready as ${user.username}. Create #message-log to record edits and deletions.`);
});
client.on(Gateway.Events.MessageUpdate, onMessageUpdate);
client.on(Gateway.Events.MessageDelete, onMessageDelete);
client.on(Gateway.Events.MessageDeleteBulk, onMessageDeleteBulk);

// Handle listener failures so the bot can keep running
client.on(Client.Events.Error, console.error);

await client.connect();
