import { UserCommand } from 'ateveryone';
import type { User } from 'atsomeone';
import { MessageFlags } from 'discord-api-types/v10';

export class AccountAge extends UserCommand {
  name = 'Account age';

  async run(interaction: UserCommand.Interaction<AccountAge>, user: User) {
    const seconds = Math.floor(Number(user.createdAt) / 1000);
    await interaction.reply({
      content: `${user} joined Discord <t:${seconds}:R>`,
      flags: MessageFlags.Ephemeral,
    });
  }
}
