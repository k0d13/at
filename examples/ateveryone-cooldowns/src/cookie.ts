import { Command } from 'ateveryone';
import { Cooldown } from './cooldown.ts';

export class Cookie extends Command {
  name = 'cookie';
  description = 'Have a cookie';
  override middlewares = [Cooldown.with(30)];

  async run(interaction: Command.Interaction<Cookie>) {
    await interaction.reply(`${interaction.user} has a cookie 🍪`);
  }
}
