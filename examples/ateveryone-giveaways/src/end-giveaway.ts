import { MessageCommand } from 'ateveryone';
import type { Message } from 'atsomeone';
import { InteractionContextType, MessageFlags, PermissionFlagsBits } from 'discord-api-types/v10';
import { Draw } from './draw.ts';
import { getGiveaway } from './giveaways.ts';

export class EndGiveaway extends MessageCommand {
  name = 'End giveaway';
  override contexts = [InteractionContextType.Guild];
  override defaultMemberPermissions = PermissionFlagsBits.ManageGuild;

  async run(interaction: MessageCommand.Interaction<EndGiveaway>, { id }: Message) {
    const giveaway = getGiveaway(id);
    if (!giveaway || giveaway.winners) {
      await interaction.reply({
        content: giveaway ? 'It has already ended' : 'That is not a giveaway',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Moves the time it had to now
    await Draw.at(new Date(), { giveaway: id }, { id });
    await interaction.reply({ content: 'Ending it now', flags: MessageFlags.Ephemeral });
  }
}
