import type { Channel, Message, PartialMessage, TextChannel } from 'atsomeone';
import { findLog } from '../find-log.ts';

export async function onMessageDeleteBulk(
  messages: (Message | PartialMessage)[],
  channel: Channel.Text | TextChannel<undefined>,
) {
  const lines = messages
    .filter((message) => message.complete())
    .toSorted((a, b) => Number(a.createdAt) - Number(b.createdAt))
    .map((message) => {
      // A forward keeps its content on the message it refers to
      const { content } = (message.forwarded && message.reference) || message;
      return `${message.createdAt.toISOString()} ${message.author.username}: ${content || 'No text'}`;
    });

  await findLog(channel.client, channel.guildId)?.send({
    content: `${messages.length} messages were deleted from ${channel}.`,
    // Attach cached messages as a file to stay within Discord's message limit
    files: lines.length ? [{ name: 'deleted.txt', data: lines.join('\n') }] : [],
  });
}
