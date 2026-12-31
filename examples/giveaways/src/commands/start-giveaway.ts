import { Command, IntegerOption, StringOption } from 'ateveryone';
import { InteractionContextType, MessageFlags, PermissionFlagsBits } from 'discord-api-types/v10';
import { Card } from '../actions/card.ts';
import { Draw } from '../draw.ts';
import { addGiveaway } from '../giveaways.ts';

const units = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };

export class StartGiveaway extends Command {
  name = 'giveaway';
  description = 'Start a giveaway in this channel';
  override contexts = [InteractionContextType.Guild];
  override defaultMemberPermissions = PermissionFlagsBits.ManageGuild;
  override actions = [Card];
  override options = {
    prize: new StringOption({
      description: 'Prize for the winners',
      required: true,
      maxLength: 100,
    }),
    duration: new StringOption({
      description: 'How long entries stay open, for example 30s, 10m, 2h or 7d',
      required: true,
    }),
    winners: new IntegerOption({
      description: 'Number of winners (1–20, default 1)',
      minValue: 1,
      maxValue: 20,
    }),
  };

  async run(
    interaction: Command.Interaction<StartGiveaway>,
    { prize, duration, winners = 1 }: Command.Options<StartGiveaway>,
  ) {
    const [, amount, unit] = /^([1-9]\d{0,2}) ?([smhd])$/i.exec(duration.trim()) ?? [];
    if (!amount || !unit) {
      await interaction.reply({
        content: 'Enter a duration such as 30s, 10m, 2h or 7d.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Get the message ID before enabling the entry button
    await interaction.deferReply();
    const { id, channelId } = await interaction.fetchReply();
    const endsAt = Date.now() + Number(amount) * units[unit.toLowerCase() as keyof typeof units];
    addGiveaway({
      id,
      channelId,
      hostId: interaction.user.id,
      prize,
      winnerCount: winners,
      endsAt,
    });

    await Card.send(interaction, { giveaway: id });
    // Use the giveaway ID so ending it early reschedules the same draw
    await Draw.at(new Date(endsAt), { giveaway: id }, { id });
  }
}
