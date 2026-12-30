import { type Client, GuildTextChannel } from 'atsomeone';

/** The #message-log of a server, if it has one the bot can see. */
export function findLog(client: Client, guildId: string | undefined) {
  const log = client.channels.cache.find(
    (channel) => channel.guildId === guildId && channel.name === 'message-log',
  );
  return log instanceof GuildTextChannel ? log : undefined;
}
