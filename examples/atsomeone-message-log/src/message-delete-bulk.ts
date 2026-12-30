import type { Channel, Message, PartialMessage, TextChannel } from 'atsomeone';
import { findLog } from './find-log.ts';

export async function onMessageDeleteBulk(
  messages: (Message | PartialMessage)[],
  channel: Channel.Text | TextChannel<undefined>,
) {
  const lines = messages
    .filter((message) => message.complete())
    .toSorted((a, b) => Number(a.createdAt) - Number(b.createdAt))
    .map(
      ({ author, content, createdAt }) =>
        `${createdAt.toISOString()} ${author.username}: ${content || 'No text'}`,
    );

  await findLog(channel.client, channel.guildId)?.send({
    content: `${messages.length} messages were deleted from ${channel} at once`,
    // Too much for a message, so what is known of them is in a file
    files: lines.length ? [{ name: 'deleted.txt', data: lines.join('\n') }] : [],
  });
}
