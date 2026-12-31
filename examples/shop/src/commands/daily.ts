import { Command } from 'ateveryone';
import { Cooldown } from '../cooldown.ts';
import { changeBags, getBag } from '../store.ts';

export class Daily extends Command {
  name = 'daily';
  description = 'Claim 25 coins every 24 hours';
  override middlewares = [Cooldown.with(86_400)];

  async run(interaction: Command.Interaction<Daily>) {
    await changeBags({ userId: interaction.user.id, item: 'coins', by: 25 });
    const { coins } = await getBag(interaction.user.id);

    await interaction.reply(`You claimed 25 coins! You now have ${coins} to spend in \`/shop\`.`);
  }
}
