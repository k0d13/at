import type { Message } from 'atsomeone';
import { ComponentType, MessageFlags } from 'discord-api-types/v10';
import { findLog } from '../find-log.ts';

export async function onMessageUpdate(message: Message, old?: Message) {
  // A link preview can trigger an update without changing the text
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
            content: `**${message.author.username}** edited [a message](${message.url}) in ${message.channel}.`,
          },
          // Reserve space for both versions and the header within the 4,000-character limit
          {
            type: ComponentType.TextDisplay,
            content: `**Before**\n${old.content.slice(0, 1800) || 'No text'}`,
          },
          { type: ComponentType.Separator },
          {
            type: ComponentType.TextDisplay,
            content: `**After**\n${message.content.slice(0, 1800) || 'No text'}`,
          },
        ],
      },
    ],
    // Don't notify users again when logging mentions
    allowedMentions: { parse: [] },
  });
}
