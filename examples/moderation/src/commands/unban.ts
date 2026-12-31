import { Command, StringOption } from 'ateveryone';
import { InteractionContextType, MessageFlags, PermissionFlagsBits } from 'discord-api-types/v10';
import { BotCan, UserCan } from '../middlewares/permissions.ts';

export class Unban extends Command {
  name = 'unban';
  description = 'Lift a ban so the user can rejoin the server';
  override contexts = [InteractionContextType.Guild];
  override defaultMemberPermissions = PermissionFlagsBits.BanMembers;
  override middlewares = [
    UserCan.with(PermissionFlagsBits.BanMembers),
    BotCan.with(PermissionFlagsBits.BanMembers),
  ];
  override options = {
    who: new StringOption({
      description: 'Banned user',
      required: true,
      autocomplete: async ({ guild, memberPermissions }, typed) => {
        // Autocomplete runs before middleware. Check permissions before revealing bans
        if (!guild || !memberPermissions?.has(PermissionFlagsBits.BanMembers)) return [];

        const bans = await guild.bans.fetch();
        return bans
          .filter(({ user }) => user.username.includes(typed.toLowerCase()) || user.id === typed)
          .map(({ user }) => ({ name: user.username, value: user.id }));
      },
    }),
  };

  async run(interaction: Command.Interaction<Unban>, { who }: Command.Options<Unban>) {
    // Users can submit values outside the autocomplete results
    const ban = await interaction.guild.bans.fetch(who).catch(() => undefined);
    if (!ban) {
      await interaction.reply({
        content: 'Select a banned user from the list.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.guild.bans.remove(ban.user, `${interaction.user.username} used /unban`);
    await interaction.reply(`Unbanned **${ban.user.username}**.`);
  }
}
