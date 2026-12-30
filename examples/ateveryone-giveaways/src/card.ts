// For action rows to take actions
import 'ateveryone/builders';
import { type ButtonBuilder, ContainerBuilder } from '@discordjs/builders';
import { View } from 'ateveryone';
import { MessageFlags } from 'discord-api-types/v10';
import { Enter } from './enter.ts';
import { getGiveaway } from './giveaways.ts';

/** What a giveaway looks like, both while it is open and after. */
export class Card extends View {
  id = 'card';
  override state = { giveaway: String };
  override actions = [Enter];

  async render({ giveaway }: View.State<Card>) {
    const { prize, hostId, winnerCount, endsAt, entrantCount, winners } = getGiveaway(giveaway)!;
    const time = `<t:${Math.ceil(endsAt / 1000)}:R>`;
    const mentions = winners?.map((id) => `<@${id}>`).join(', ');
    const details = [
      `### ${prize}`,
      winners ? (mentions ? `Won by ${mentions}` : 'Nobody won') : `Ends ${time}`,
      `-# From <@${hostId}>, ${winnerCount} to win, ${entrantCount} entered${winners ? `, ended ${time}` : ''}`,
    ].join('\n');

    return {
      flags: MessageFlags.IsComponentsV2,
      components: [
        new ContainerBuilder()
          .addTextDisplayComponents((text) => text.setContent(details))
          .addActionRowComponents<ButtonBuilder>((row) =>
            row.addComponents(Enter.with({}, winners && { label: 'Ended', disabled: true })),
          ),
      ],
      allowedMentions: { parse: [] },
    };
  }
}
