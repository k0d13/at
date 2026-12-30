// For action rows to take actions
import 'ateveryone/builders';
import {
  ActionRowBuilder,
  type ButtonBuilder,
  EmbedBuilder,
  type StringSelectMenuBuilder,
} from '@discordjs/builders';
import { Command, StringSelect, View } from 'ateveryone';
import { MessageFlags } from 'discord-api-types/v10';
import { colours } from './colour.ts';

export class Colours extends Command {
  name = 'colours';
  description = 'Look through every colour';
  override actions = [ColourList];

  async run(interaction: Command.Interaction<Colours>) {
    await ColourList.reply(interaction, { by: interaction.user.id, index: 0 });
  }
}

export class ColourList extends View {
  id = 'colour-list';
  override state = { by: String, index: Number };
  override actions = [JumpToColour];

  async render(interaction: View.Interaction<ColourList>, { by, index }: View.State<ColourList>) {
    if (interaction.user.id !== by) {
      await interaction.reply({
        content: 'Use `/colours` to look through your own',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const all = Object.entries(colours);
    const [name, color] = all[index]!;
    return {
      embeds: [
        new EmbedBuilder()
          .setTitle(name)
          .setColor(color)
          .setFooter({ text: `${index + 1} of ${all.length}` }),
      ],
      components: [
        new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(JumpToColour.with({ by })),
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          ColourList.with({ by, index: index - 1 }, { label: 'Back', disabled: index === 0 }),
          ColourList.with(
            { by, index: index + 1 },
            { label: 'Next', disabled: index === all.length - 1 },
          ),
        ),
      ],
    };
  }
}

export class JumpToColour extends StringSelect {
  id = 'jump-to-colour';
  override placeholder = 'Jump to a colour';
  override state = { by: String };
  choices = Object.keys(colours);

  async run(
    interaction: StringSelect.Interaction<JumpToColour>,
    [name]: string[],
    { by }: StringSelect.State<JumpToColour>,
  ) {
    await ColourList.update(interaction, { by, index: this.choices.indexOf(name!) });
  }
}
