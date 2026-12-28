import { Command, GuildOnly, StringOption, UserOption } from 'maclary';

export class Hug extends Command {
  name = 'hug';
  description = 'Hug someone';
  override options = {
    who: new UserOption({ description: 'Who to hug', required: true }),
    note: new StringOption({ description: 'Something to say', maxLength: 200 }),
  };
  override preconditions = [GuildOnly];

  async run(interaction: Command.Interaction<Hug>, { who, note }: Command.Options<Hug>) {
    await interaction.reply(`${interaction.user} hugs ${who}${note ? `: ${note}` : ''}`);
  }
}
