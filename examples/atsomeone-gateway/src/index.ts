import { Gateway } from '@atsomeone/gateway';
import { Client } from 'atsomeone';
import { GatewayIntentBits } from 'discord-api-types/v10';

const client = new Client({
  env: { token: process.env.DISCORD_TOKEN },
  plugins: [new Gateway({ intents: GatewayIntentBits.Guilds | GatewayIntentBits.GuildMessages })],
  // Kept so that a deleted message can say who wrote it
  cache: { messages: 1000 },
});

client.on(Gateway.Events.Ready, (user) =>
  console.log(`Ready as ${user.username}, try deleting a message`),
);
client.on(Gateway.Events.GuildCreate, (guild, joined) => {
  if (joined) console.log(`Added to ${guild}`);
});

client.on(Gateway.Events.MessageDelete, async (message) => {
  if (!message.complete() || message.author.bot) return;
  await message.channel.send(`${message.author.username} had a message here`);
});

// Without this, a listener that throws would stop the bot
client.on(Gateway.Events.Error, console.error);

await client.plugin(Gateway).connect();
