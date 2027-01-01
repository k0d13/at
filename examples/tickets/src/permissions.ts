import { BotPermissions, UserPermissions } from 'ateveryone';
import type { RepliableInteraction } from 'atsomeone';
import { MessageFlags, PermissionFlagsBits } from 'discord-api-types/v10';
import { say } from './i18n.ts';

export class ManagersOnly extends UserPermissions {
  permissions = PermissionFlagsBits.ManageGuild;

  override async denied(interaction: RepliableInteraction) {
    const missing = `${this.missing}`;
    await interaction.reply({
      content: say`You need ${missing} to use this command.`,
      flags: MessageFlags.Ephemeral,
    });
  }
}

export class BotCanOpenTickets extends BotPermissions {
  permissions =
    PermissionFlagsBits.ViewChannel |
    PermissionFlagsBits.SendMessages |
    PermissionFlagsBits.CreatePrivateThreads |
    PermissionFlagsBits.SendMessagesInThreads |
    PermissionFlagsBits.ManageThreads;

  override async denied(interaction: RepliableInteraction) {
    const missing = `${this.missing}`;
    await interaction.reply({
      content: say`I need ${missing} to perform this action.`,
      flags: MessageFlags.Ephemeral,
    });
  }
}
