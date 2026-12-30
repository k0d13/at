import { Task } from '@ateveryone/schedule';
import { PartialMessage } from 'atsomeone';
import { Card } from './card.ts';
import { getGiveaway, pickWinners } from './giveaways.ts';

/** Ends a giveaway, by picking the winners and telling everyone. */
export class Draw extends Task {
  id = 'draw';
  override state = { giveaway: String };

  async run({ giveaway: id }: Task.State<Draw>) {
    const giveaway = getGiveaway(id);
    if (!giveaway) return;

    // There are some already if this was tried before, and Discord could not be reached
    const winners = giveaway.winners ?? pickWinners(giveaway);
    const message = new PartialMessage(this.client, { id, channel_id: giveaway.channelId });
    await Card.update(message, { giveaway: id });
    if (!winners.length) return;

    // Editing the card pings nobody
    await message.reply({
      content: `Congratulations ${winners.map((winner) => `<@${winner}>`).join(', ')}, you won **${giveaway.prize}**!`,
      allowedMentions: { users: winners },
      // Discord only sends one with this, if the task runs twice at about the same time
      nonce: id,
      enforceNonce: true,
    });
  }
}
