// Let Discord.js action rows accept framework actions
import 'ateveryone/builders';
import { type ButtonBuilder, ContainerBuilder } from '@discordjs/builders';
import { View } from 'ateveryone';
import { MessageFlags } from 'discord-api-types/v10';
import { getGiveaway } from '../giveaways.ts';
import { Enter } from './enter.ts';

/** Displays the entry button while a giveaway is open and the results after the draw. */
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
      winners ? (mentions ? `Won by ${mentions}` : 'No entries this time.') : `Ends ${time}`,
      `-# Hosted by <@${hostId}> · ${entrantCount} entered · ${winners ? `Ended ${time}` : `${winnerCount} winner${winnerCount === 1 ? '' : 's'}`}`,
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
