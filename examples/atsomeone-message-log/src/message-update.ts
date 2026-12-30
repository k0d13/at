import type { Message } from 'atsomeone';
import { ComponentType, MessageFlags } from 'discord-api-types/v10';
import { findLog } from './find-log.ts';

export async function onMessageUpdate(message: Message, old?: Message) {
  // Discord also sends this when it adds the preview of a link
  if (!old || message.author.bot || old.content === message.content) return;

  await findLog(message.client, message.guildId)?.send({
    flags: MessageFlags.IsComponentsV2,
    components: [
      {
        type: ComponentType.Container,
        accentColor: 0xfee75c,
        components: [
          {
            type: ComponentType.TextDisplay,
            content: `**${message.author.username}** edited [a message](${message.url}) in ${message.channel}`,
          },
          // A message has room for 4000 letters in all
          { type: ComponentType.TextDisplay, content: old.content.slice(0, 1800) || 'No text' },
          { type: ComponentType.Separator },
          { type: ComponentType.TextDisplay, content: message.content.slice(0, 1800) || 'No text' },
        ],
      },
    ],
    // Or logging a mention would mention them again
    allowedMentions: { parse: [] },
  });
}
