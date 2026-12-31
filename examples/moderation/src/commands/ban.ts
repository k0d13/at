import { Command, IntegerOption, StringOption, UserOption } from 'ateveryone';
import { InteractionContextType, PermissionFlagsBits } from 'discord-api-types/v10';
import { Outranks } from '../middlewares/outranks.ts';
import { BotCan, UserCan } from '../middlewares/permissions.ts';

export class Ban extends Command {
  name = 'ban';
  description = "Ban a user from the server, even if they've already left";
  override contexts = [InteractionContextType.Guild];
  override defaultMemberPermissions = PermissionFlagsBits.BanMembers;
  override middlewares = [
    UserCan.with(PermissionFlagsBits.BanMembers),
    BotCan.with(PermissionFlagsBits.BanMembers),
    Outranks,
  ];
  override options = {
    who: new UserOption({ description: 'User to ban', required: true }),
    reason: new StringOption({ description: 'Reason to record in the audit log', maxLength: 400 }),
    messages: new IntegerOption({
      description: 'How much of their message history to delete (default none)',
      choices: [
        { name: 'Last hour', value: 3600 },
        { name: 'Last 24 hours', value: 86_400 },
        { name: 'Last 7 days', value: 604_800 },
      ],
    }),
  };

  async run(
    interaction: Command.Interaction<Ban>,
    { who, reason = 'No reason given', messages }: Command.Options<Ban>,
  ) {
    // Discord records the bot as the actor. Include the moderator in the reason
    await interaction.guild.bans.create(
      who,
      { deleteMessageSeconds: messages ?? 0 },
      `${interaction.user.username}: ${reason}`,
    );
    await interaction.reply({
      content: `Banned **${who.username}**. Reason: ${reason}`,
      allowedMentions: { parse: [] },
    });
  }
}
