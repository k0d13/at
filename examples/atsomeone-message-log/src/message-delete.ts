import type { Message, PartialMessage } from 'atsomeone';
import { ComponentType, MessageFlags } from 'discord-api-types/v10';
import { findLog } from './find-log.ts';

export async function onMessageDelete(message: Message | PartialMessage) {
  // Only an id is known of one from before the bot started
  if (!message.complete() || message.author.bot) return;

  const files = message.attachments.map(({ filename }) => filename).join(', ');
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
                content: `A message from **${message.author.username}** was deleted in ${message.channel}`,
              },
              {
                type: ComponentType.TextDisplay,
                // A message has room for 4000 letters in all, which one from Nitro can fill
                content: message.content.slice(0, 3000) || 'No text',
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
    // Or logging a mention would mention them again
    allowedMentions: { parse: [] },
  });
}
