import { MessageCommand } from 'ateveryone';
import type { Message } from 'atsomeone';
import { InteractionContextType, MessageFlags, PermissionFlagsBits } from 'discord-api-types/v10';
import { Card } from '../actions/card.ts';
import { getGiveaway, pickWinners } from '../giveaways.ts';

export class RerollGiveaway extends MessageCommand {
  name = 'Reroll giveaway';
  override contexts = [InteractionContextType.Guild];
  override defaultMemberPermissions = PermissionFlagsBits.ManageGuild;

  async run(interaction: MessageCommand.Interaction<RerollGiveaway>, message: Message) {
    const giveaway = getGiveaway(message.id);
    if (!giveaway?.winners) {
      await interaction.reply({
        content: giveaway
          ? 'Wait for the giveaway to end before rerolling.'
          : "This message isn't a giveaway.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (giveaway.entrantCount <= giveaway.winners.length) {
      await interaction.reply({
        content: 'There are no other entrants to draw from.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const winners = pickWinners(giveaway);
    await interaction.reply({
      content: `Reroll complete! ${winners.map((winner) => `<@${winner}>`).join(', ')} won **${giveaway.prize}**!`,
      allowedMentions: { users: winners },
    });
    await Card.update(message, { giveaway: message.id });
  }
}
