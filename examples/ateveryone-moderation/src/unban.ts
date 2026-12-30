import { Command, StringOption } from 'ateveryone';
import { InteractionContextType, MessageFlags, PermissionFlagsBits } from 'discord-api-types/v10';
import { BotCan, UserCan } from './permissions.ts';

export class Unban extends Command {
  name = 'unban';
  description = 'Let someone back in';
  override contexts = [InteractionContextType.Guild];
  override defaultMemberPermissions = PermissionFlagsBits.BanMembers;
  override middlewares = [
    UserCan.with(PermissionFlagsBits.BanMembers),
    BotCan.with(PermissionFlagsBits.BanMembers),
  ];
  override options = {
    who: new StringOption({
      description: 'Who to unban',
      required: true,
      autocomplete: async ({ guild, memberPermissions }, typed) => {
        // Middlewares are not run while someone types, and bans are not for everyone to see
        if (!guild || !memberPermissions?.has(PermissionFlagsBits.BanMembers)) return [];

        const bans = await guild.fetchBans();
        return bans
          .filter(({ user }) => user.username.includes(typed.toLowerCase()) || user.id === typed)
          .map(({ user }) => ({ name: user.username, value: user.id }));
      },
    }),
  };

  async run(interaction: Command.Interaction<Unban>, { who }: Command.Options<Unban>) {
    // Autocomplete only suggests, so anything can be sent
    const ban = await interaction.guild.fetchBan(who).catch(() => undefined);
    if (!ban) {
      await interaction.reply({
        content: 'Pick someone from the list',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.guild.unban(ban.user, `${interaction.user.username} used /unban`);
    await interaction.reply(`Unbanned **${ban.user.username}**`);
  }
}
