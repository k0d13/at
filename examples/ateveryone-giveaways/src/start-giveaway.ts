import { Command, IntegerOption, StringOption } from 'ateveryone';
import { InteractionContextType, MessageFlags, PermissionFlagsBits } from 'discord-api-types/v10';
import { Card } from './card.ts';
import { Draw } from './draw.ts';
import { Enter } from './enter.ts';
import { addGiveaway, getGiveaway } from './giveaways.ts';

const units = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };

export class StartGiveaway extends Command {
  name = 'giveaway';
  description = 'Give something away';
  override contexts = [InteractionContextType.Guild];
  override defaultMemberPermissions = PermissionFlagsBits.ManageGuild;
  override actions = [Enter];
  override options = {
    prize: new StringOption({ description: 'What to give away', required: true, maxLength: 100 }),
    duration: new StringOption({
      description: 'How long it is open, such as 30s, 10m, 2h or 7d',
      required: true,
    }),
    winners: new IntegerOption({
      description: 'How many people can win, 1 if you leave it out',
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
        content: 'Write the duration like 30s, 10m, 2h or 7d',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // The id of the message is needed before anyone can press the button on it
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

    await interaction.editReply({
      components: [new Card(getGiveaway(id)!)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
    // It can end before the next minute starts
    new Draw(interaction.client).run();
  }
}
