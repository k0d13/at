import { ContainerBuilder } from '@discordjs/builders';
import { Command, UserOption } from 'ateveryone';
import { MessageFlags } from 'discord-api-types/v10';
import { items } from '../items.ts';
import { getBag } from '../store.ts';

export class Bag extends Command {
  name = 'bag';
  description = "Check your coins and bakery items or view another user's bag";
  override options = {
    who: new UserOption({ description: 'Whose bag to open (defaults to yours)' }),
  };

  async run(
    interaction: Command.Interaction<Bag>,
    { who = interaction.user }: Command.Options<Bag>,
  ) {
    const bag = await getBag(who.id);
    const owned = items.filter(({ name }) => bag.items[name]);

    await interaction.reply({
      flags: MessageFlags.IsComponentsV2,
      components: [
        new ContainerBuilder()
          .addTextDisplayComponents((text) => text.setContent(`### ${who}'s bag`))
          .addTextDisplayComponents((text) =>
            text.setContent(
              owned.map(({ emoji, name }) => `${emoji} ${bag.items[name]} × ${name}`).join('\n') ||
                'No bakery items yet.',
            ),
          )
          .addSeparatorComponents((separator) => separator)
          .addTextDisplayComponents((text) =>
            text.setContent(`🪙 ${bag.coins} coin${bag.coins === 1 ? '' : 's'}`),
          ),
      ],
      // Viewing another user's bag shouldn't ping them
      allowedMentions: { parse: [] },
    });
  }
}
