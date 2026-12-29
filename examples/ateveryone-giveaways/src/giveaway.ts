import { Command, IntegerOption, StringOption } from 'ateveryone';
import { ComponentType, InteractionContextType } from 'discord-api-types/v10';
import { Enter } from './enter.ts';
import { giveaways } from './giveaways.ts';

export class Giveaway extends Command {
  name = 'giveaway';
  description = 'Give something away';
  override options = {
    prize: new StringOption({ description: 'What to give away', required: true, maxLength: 100 }),
    minutes: new IntegerOption({ description: 'How long it is open', required: true, minValue: 1 }),
  };
  override contexts = [InteractionContextType.Guild];
  override actions = [Enter];

  async run(
    interaction: Command.Interaction<Giveaway>,
    { prize, minutes }: Command.Options<Giveaway>,
  ) {
    const { id, channel } = interaction;
    if (!channel) return;

    const endsAt = Date.now() + minutes * 60_000;
    giveaways.set(id, { channelId: channel.id, prize, endsAt, entrants: new Set() });

    await interaction.reply({
      content: `Giving away **${prize}**, ending <t:${Math.ceil(endsAt / 1000)}:R>`,
      components: [{ type: ComponentType.ActionRow, components: [Enter.with({ giveaway: id })] }],
    });
  }
}
