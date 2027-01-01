import { Command, StringOption, UserOption } from 'ateveryone';
import { InteractionContextType, MessageFlags, PermissionFlagsBits } from 'discord-api-types/v10';
import { Outranks } from '../middlewares/outranks.ts';
import { BotCan, UserCan } from '../middlewares/permissions.ts';

export class Kick extends Command {
  name = 'kick';
  description = 'Remove a member from the server without banning them';
  override contexts = [InteractionContextType.Guild];
  override defaultMemberPermissions = PermissionFlagsBits.KickMembers;
  override middlewares = [
    UserCan.with(PermissionFlagsBits.KickMembers),
    BotCan.with(PermissionFlagsBits.KickMembers),
    Outranks,
  ];
  override options = {
    who: new UserOption({ description: 'Member to kick', required: true }),
    reason: new StringOption({ description: 'Reason to record in the audit log', maxLength: 400 }),
  };

  async run(
    interaction: Command.Interaction<Kick>,
    { who, reason = 'No reason given' }: Command.Options<Kick>,
  ) {
    const member = interaction.options.getMember('who');
    if (!member) {
      await interaction.reply({
        content: `${who} isn't a member of this server.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await member.kick(`${interaction.user.username}: ${reason}`);
    await interaction.reply({
      content: `Kicked **${who.username}**. Reason: ${reason}`,
      allowedMentions: { parse: [] },
    });
  }
}
