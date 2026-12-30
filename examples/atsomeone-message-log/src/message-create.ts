import type { Message } from 'atsomeone';

/** What the latest messages said, by id. An edit replaces that in the cache before it is heard of. */
export const texts = new Map<string, string>();

export function onMessageCreate(message: Message) {
  if (message.author.bot) return;

  texts.set(message.id, message.content);
  if (texts.size > 10_000) texts.delete(texts.keys().next().value!);
}
