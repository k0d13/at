import { type Client, GuildTextChannel } from 'atsomeone';

/** Finds the server's #message-log channel if the bot can see it. */
export function findLog(client: Client, guildId: string | undefined) {
  const log = client.channels.cache.find(
    (channel) => channel.guildId === guildId && channel.name === 'message-log',
  );
  return log instanceof GuildTextChannel ? log : undefined;
}
