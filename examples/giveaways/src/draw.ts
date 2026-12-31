import { Task } from '@ateveryone/schedule';
import { PartialMessage } from 'atsomeone';
import { Card } from './actions/card.ts';
import { getGiveaway, pickWinners } from './giveaways.ts';

/** Draws the winners, updates the giveaway card and notifies the winners. */
export class Draw extends Task {
  id = 'draw';
  override state = { giveaway: String };

  async run({ giveaway: id }: Task.State<Draw>) {
    const giveaway = getGiveaway(id);
    if (!giveaway) return;

    // A previous attempt may have saved the winners before Discord became unreachable
    const winners = giveaway.winners ?? pickWinners(giveaway);
    const message = new PartialMessage(this.client, { id, channel_id: giveaway.channelId });
    await Card.update(message, { giveaway: id });
    if (!winners.length) return;

    // Editing the card alone won't notify the winners
    await message.reply({
      content: `Congratulations, ${winners.map((winner) => `<@${winner}>`).join(', ')}! You won **${giveaway.prize}**!`,
      allowedMentions: { users: winners },
      // Reuse the nonce so Discord can deduplicate retries close together
      nonce: id,
      enforceNonce: true,
    });
  }
}
