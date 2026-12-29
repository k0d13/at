import { Task } from 'ateveryone';
import { TextChannel } from 'atsomeone';
import { giveaways } from './giveaways.ts';

export class Draw extends Task {
  schedule = '* * * * *';

  async run() {
    for (const [id, { channelId, prize, endsAt, entrants }] of giveaways) {
      if (endsAt > Date.now()) continue;

      // Before anything slow, so that the next run cannot draw it again
      giveaways.delete(id);

      const winner = [...entrants][Math.floor(Math.random() * entrants.size)];
      const channel = await this.client.channels.fetch(channelId);
      if (!(channel instanceof TextChannel)) continue;

      await channel.send(
        winner ? `<@${winner}> won **${prize}**!` : `Nobody entered to win **${prize}**`,
      );
    }
  }
}
