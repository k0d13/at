import { userMention } from '@discordjs/formatters';
import { Button, Command, StringOption, UserOption } from 'ateveryone';
import { ComponentType, InteractionContextType, MessageFlags } from 'discord-api-types/v10';
import { say } from './i18n.ts';

export class Hug extends Command {
  name = say`hug`;
  description = say`Hug someone`;
  override options = {
    who: new UserOption({ name: say`who`, description: say`Who to hug`, required: true }),
    how: new StringOption({
      name: say`how`,
      description: say`How to hug them`,
      choices: [
        { name: say`Gently`, value: 'gently' },
        { name: say`Tightly`, value: 'tightly' },
      ],
    }),
  };
  override contexts = [InteractionContextType.Guild];
  override actions = [HugBack];

  async run(interaction: Command.Interaction<Hug>, { who, how }: Command.Options<Hug>) {
    const { user } = interaction;
    const button = HugBack.with({ from: user.id, to: who.id });
    await interaction.reply({
      content: say.select(how ?? 'other', {
        gently: say`${user} gently hugs ${who}`,
        tightly: say`${user} hugs ${who} tightly`,
        other: say`${user} hugs ${who}`,
      }),
      components: [{ type: ComponentType.ActionRow, components: [button] }],
    });
  }
}

export class HugBack extends Button {
  id = 'hug-back';
  label = say`Hug back`;
  override state = { from: String, to: String };

  async run(interaction: Button.Interaction<HugBack>, { from, to }: Button.State<HugBack>) {
    if (interaction.user.id !== to) {
      await interaction.reply({
        content: say`This hug was not for you`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.update({
      content: say`${userMention(from)} and ${userMention(to)} hug`,
      components: [],
    });
  }
}
