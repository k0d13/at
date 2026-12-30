import { Button } from 'ateveryone';
import { MessageFlags } from 'discord-api-types/v10';
import { updateCardSoon } from './card.ts';
import { getGiveaway, toggleEntrant } from './giveaways.ts';

export class Enter extends Button {
  id = 'enter';
  label = 'Enter';

  async run(interaction: Button.Interaction<Enter>) {
    const { client, message, user } = interaction;
    const giveaway = getGiveaway(message.id);
    // It can be over for a moment before the winners are picked
    if (!giveaway || giveaway.winners || giveaway.endsAt <= Date.now()) {
      await interaction.reply({ content: 'This one has ended', flags: MessageFlags.Ephemeral });
      return;
    }

    const isIn = toggleEntrant(giveaway.id, user.id);
    updateCardSoon(client, giveaway.id);
    await interaction.reply({
      content: isIn ? 'You are in, good luck! Press again to leave' : 'You are out',
      flags: MessageFlags.Ephemeral,
    });
  }
}
