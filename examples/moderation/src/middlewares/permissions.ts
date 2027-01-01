import { BotPermissions, UserPermissions } from 'ateveryone';
import type { RepliableInteraction } from 'atsomeone';
import { MessageFlags } from 'discord-api-types/v10';

export abstract class UserCan extends UserPermissions {
  override async denied(interaction: RepliableInteraction) {
    await interaction.reply({
      content: `You need ${this.missing} to use this command.`,
      flags: MessageFlags.Ephemeral,
    });
  }

  static with(permissions: bigint): new () => UserCan {
    return class extends UserCan {
      permissions = permissions;
    };
  }
}

export abstract class BotCan extends BotPermissions {
  override async denied(interaction: RepliableInteraction) {
    await interaction.reply({
      content: `I need ${this.missing} to perform this action.`,
      flags: MessageFlags.Ephemeral,
    });
  }

  static with(permissions: bigint): new () => BotCan {
    return class extends BotCan {
      permissions = permissions;
    };
  }
}
