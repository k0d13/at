import { Button } from 'ateveryone';
import { MessageFlags } from 'discord-api-types/v10';
import { getGiveaway, toggleEntrant } from '../giveaways.ts';
import { Card } from './card.ts';

export class Enter extends Button {
  id = 'enter';
  label = 'Enter';

  async run(interaction: Button.Interaction<Enter>) {
    const { message, user } = interaction;
    const giveaway = getGiveaway(message.id);
    // Entries close at the deadline, even if the draw hasn't run yet
    if (!giveaway || giveaway.winners || giveaway.endsAt <= Date.now()) {
      await interaction.reply({
        content: 'Entries are closed for this giveaway.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const isIn = toggleEntrant(giveaway.id, user.id);
    await interaction.reply({
      content: isIn
        ? "You're in! Select Enter again to leave the giveaway."
        : "You've left the giveaway.",
      flags: MessageFlags.Ephemeral,
    });
    await Card.update(message, { giveaway: giveaway.id });
  }
}
