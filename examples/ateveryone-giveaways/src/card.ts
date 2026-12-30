// For action rows to take actions
import 'ateveryone/builders';
import { type ButtonBuilder, ContainerBuilder } from '@discordjs/builders';
import { type Client, PartialMessage } from 'atsomeone';
import { Enter } from './enter.ts';
import { type Giveaway, getGiveaway } from './giveaways.ts';

/** What a giveaway looks like, both while it is open and after. */
export class Card extends ContainerBuilder {
  constructor({ prize, hostId, winnerCount, endsAt, entrantCount, winners }: Giveaway) {
    super();
    const time = `<t:${Math.ceil(endsAt / 1000)}:R>`;
    const mentions = winners?.map((id) => `<@${id}>`).join(', ');
    const details = [
      `### ${prize}`,
      winners ? (mentions ? `Won by ${mentions}` : 'Nobody won') : `Ends ${time}`,
      `-# From <@${hostId}>, ${winnerCount} to win, ${entrantCount} entered${winners ? `, ended ${time}` : ''}`,
    ].join('\n');

    this.addTextDisplayComponents((text) => text.setContent(details));
    this.addActionRowComponents<ButtonBuilder>((row) =>
      row.addComponents(Enter.with({}, winners && { label: 'Ended', disabled: true })),
    );
  }
}

// One edit at a time for each giveaway, or an old one could arrive last and open it again
const edits = new Map<string, Promise<unknown>>();
const waiting = new Set<string>();

/** Show a giveaway as it is now. */
export async function updateCard(client: Client, id: string) {
  const before = edits.get(id);
  const edit = (async () => {
    await before?.catch(() => {});
    const giveaway = getGiveaway(id)!;
    const message = new PartialMessage(client, { id, channel_id: giveaway.channelId });
    await message.edit({ components: [new Card(giveaway)], allowedMentions: { parse: [] } });
  })();

  edits.set(id, edit);
  try {
    await edit;
  } finally {
    if (edits.get(id) === edit) edits.delete(id);
  }
}

/** Show it within 3 seconds, with one edit however many people enter until then. */
export function updateCardSoon(client: Client, id: string) {
  if (waiting.has(id)) return;

  waiting.add(id);
  setTimeout(() => {
    waiting.delete(id);
    updateCard(client, id).catch(console.error);
  }, 3000);
}
