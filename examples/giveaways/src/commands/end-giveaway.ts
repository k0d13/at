import { MessageCommand } from 'ateveryone';
import type { Message } from 'atsomeone';
import { InteractionContextType, MessageFlags, PermissionFlagsBits } from 'discord-api-types/v10';
import { Draw } from '../draw.ts';
import { getGiveaway } from '../giveaways.ts';

export class EndGiveaway extends MessageCommand {
  name = 'End giveaway';
  override contexts = [InteractionContextType.Guild];
  override defaultMemberPermissions = PermissionFlagsBits.ManageGuild;

  async run(interaction: MessageCommand.Interaction<EndGiveaway>, { id }: Message) {
    const giveaway = getGiveaway(id);
    if (!giveaway || giveaway.winners) {
      await interaction.reply({
        content: giveaway ? 'This giveaway has already ended.' : "This message isn't a giveaway.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Reschedule the existing draw to run immediately
    await Draw.at(new Date(), { giveaway: id }, { id });
    await interaction.reply({ content: 'Ending the giveaway now.', flags: MessageFlags.Ephemeral });
  }
}
