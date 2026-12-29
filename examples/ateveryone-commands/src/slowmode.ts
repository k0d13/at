import { BotPermissions, Command, IntegerOption, UserPermissions } from 'ateveryone';
import type { RepliableInteraction } from 'atsomeone';
import { InteractionContextType, MessageFlags, PermissionFlagsBits } from 'discord-api-types/v10';

export class Slowmode extends Command {
  name = 'slowmode';
  description = 'Slow this channel down';
  override options = {
    seconds: new IntegerOption({
      description: 'How long to wait between messages, or 0 to turn it off',
      required: true,
      minValue: 0,
      maxValue: 21_600,
    }),
  };
  override contexts = [InteractionContextType.Guild];
  override middlewares = [ManagersOnly, BotCanManage];

  async run(interaction: Command.Interaction<Slowmode>, { seconds }: Command.Options<Slowmode>) {
    await interaction.channel?.edit({ rateLimitPerUser: seconds });
    await interaction.reply(seconds ? `Slowmode is now ${seconds} seconds` : 'Slowmode is now off');
  }
}

class ManagersOnly extends UserPermissions {
  permissions = PermissionFlagsBits.ManageChannels;

  async denied(interaction: RepliableInteraction) {
    await interaction.reply({
      content: `You need ${this.missing} to use this`,
      flags: MessageFlags.Ephemeral,
    });
  }
}

class BotCanManage extends BotPermissions {
  permissions = PermissionFlagsBits.ManageChannels;

  async denied(interaction: RepliableInteraction) {
    await interaction.reply({
      content: `I need ${this.missing} to do this`,
      flags: MessageFlags.Ephemeral,
    });
  }
}
