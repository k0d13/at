import { Command } from 'maclary';

export class Cookie extends Command {
  name = 'cookie';
  description = 'Have a cookie';
  // In seconds, for each user
  override cooldown = 30;

  async run(interaction: Command.Interaction<Cookie>) {
    await interaction.reply(`${interaction.user} has a cookie 🍪`);
  }
}
