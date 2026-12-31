import type { Message, PartialMessage } from 'atsomeone';
import { ComponentType, MessageFlags } from 'discord-api-types/v10';
import { findLog } from '../find-log.ts';

export async function onMessageDelete(message: Message | PartialMessage) {
  // Only the ID may be available for messages sent before startup
  if (!message.complete() || message.author.bot) return;

  // A forward keeps its content on the message it refers to
  const { content, attachments = [] } = (message.forwarded && message.reference) || message;
  const files = attachments.map(({ filename }) => filename).join(', ');
  const details = [
    `Sent <t:${Math.floor(Number(message.createdAt) / 1000)}:f>`,
    ...(files ? [`with ${files}`] : []),
  ].join(', ');

  await findLog(message.client, message.guildId)?.send({
    flags: MessageFlags.IsComponentsV2,
    components: [
      {
        type: ComponentType.Container,
        accentColor: 0xed4245,
        components: [
          {
            type: ComponentType.Section,
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `A message from **${message.author.username}** was deleted in ${message.channel}.`,
              },
              {
                type: ComponentType.TextDisplay,
                // Leave room for metadata within Discord's 4,000-character limit
                content: content?.slice(0, 3000) || 'No text',
              },
              { type: ComponentType.TextDisplay, content: `-# ${details.slice(0, 500)}` },
            ],
            accessory: {
              type: ComponentType.Thumbnail,
              media: { url: message.author.displayAvatarUrl() },
            },
          },
        ],
      },
    ],
    // Don't notify users again when logging mentions
    allowedMentions: { parse: [] },
  });
}
