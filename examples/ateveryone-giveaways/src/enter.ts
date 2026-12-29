import { Button } from 'ateveryone';
import { MessageFlags } from 'discord-api-types/v10';
import { giveaways } from './giveaways.ts';

export class Enter extends Button {
  id = 'enter';
  label = 'Enter';
  override state = { giveaway: String };

  async run(interaction: Button.Interaction<Enter>, { giveaway: id }: Button.State<Enter>) {
    const giveaway = giveaways.get(id);
    giveaway?.entrants.add(interaction.user.id);

    await interaction.reply({
      content: giveaway ? 'You are in, good luck!' : 'This one has ended',
      flags: MessageFlags.Ephemeral,
    });
  }
}
