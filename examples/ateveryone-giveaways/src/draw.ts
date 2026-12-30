import { Task } from 'ateveryone';
import { type Client, PartialMessage } from 'atsomeone';
import { Card } from './card.ts';
import { getEndingBefore, getGiveaway, pickWinners } from './giveaways.ts';

// Those with a timer already, as this can also run between two minutes
const timers = new Set<string>();

/** Sets a timer for each giveaway that ends before this runs again. */
export class Draw extends Task {
  schedule = '* * * * *';

  run() {
    // A little over a minute, in case the next run is late
    for (const { id, endsAt } of getEndingBefore(Date.now() + 65_000)) {
      if (timers.has(id)) continue;

      timers.add(id);
      const delay = Math.max(endsAt - Date.now(), 0);
      setTimeout(() => {
        timers.delete(id);
        endGiveaway(this.client, id).catch(console.error);
      }, delay);
    }
  }
}

/** Pick the winners and tell everyone. Does nothing if it has ended. */
export async function endGiveaway(client: Client, id: string) {
  const giveaway = getGiveaway(id);
  if (!giveaway || giveaway.winners) return;

  // Nothing is awaited before this, so the timer and the command cannot both end it
  const winners = pickWinners(giveaway);
  const message = new PartialMessage(client, { id, channel_id: giveaway.channelId });
  await Card.update(message, { giveaway: id });
  if (!winners.length) return;

  // Editing the card pings nobody
  await message.reply({
    content: `Congratulations ${winners.map((winner) => `<@${winner}>`).join(', ')}, you won **${giveaway.prize}**!`,
    allowedMentions: { users: winners },
  });
}
