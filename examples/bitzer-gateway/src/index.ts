import { Gateway } from '@bitzer/gateway';
import { Client } from 'bitzer';
import { ChannelType, GatewayIntentBits } from 'discord-api-types/v10';

const client = new Client({
  env: { token: process.env.DISCORD_TOKEN },
  plugins: [new Gateway({ intents: GatewayIntentBits.Guilds })],
  // Kept so that update events can say how something was before
  cache: { guilds: Infinity, channels: Infinity },
});

client.on('ready', (user) => console.log(`Ready as ${user.username}, try renaming a channel`));
client.on('guildCreate', (guild, joined) => {
  if (joined) console.log(`Added to ${guild}`);
});

client.on('channelUpdate', async (channel, old) => {
  if (channel.type !== ChannelType.GuildText) return;
  if (!old || old.name === channel.name) return;
  await channel.send(`This used to be called ${old.name}`);
});

// Without this, a listener that throws would stop the bot
client.on('error', console.error);

await client.plugin(Gateway).connect();
