import { Command, StringOption, UserOption } from 'ateveryone';
import { InteractionContextType } from 'discord-api-types/v10';

export class Hug extends Command {
  name = 'hug';
  description = 'Hug someone';
  override options = {
    who: new UserOption({ description: 'Who to hug', required: true }),
    note: new StringOption({ description: 'Something to say', maxLength: 200 }),
  };
  override contexts = [InteractionContextType.Guild];

  async run(interaction: Command.Interaction<Hug>, { who, note }: Command.Options<Hug>) {
    await interaction.reply(`${interaction.user} hugs ${who}${note ? `: ${note}` : ''}`);
  }
}
