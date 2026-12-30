import { Command, IntegerOption, StringOption, UserOption } from 'ateveryone';
import { InteractionContextType, PermissionFlagsBits } from 'discord-api-types/v10';
import { Outranks } from './outranks.ts';
import { BotCan, UserCan } from './permissions.ts';

export class Ban extends Command {
  name = 'ban';
  description = 'Ban someone, even if they have left';
  override contexts = [InteractionContextType.Guild];
  override defaultMemberPermissions = PermissionFlagsBits.BanMembers;
  override middlewares = [
    UserCan.with(PermissionFlagsBits.BanMembers),
    BotCan.with(PermissionFlagsBits.BanMembers),
    Outranks,
  ];
  override options = {
    who: new UserOption({ description: 'Who to ban', required: true }),
    reason: new StringOption({ description: 'Why, for the audit log', maxLength: 400 }),
    messages: new IntegerOption({
      description: 'Which of their messages to delete, none if you leave it out',
      choices: [
        { name: 'The last hour', value: 3600 },
        { name: 'The last day', value: 86_400 },
        { name: 'The last week', value: 604_800 },
      ],
    }),
  };

  async run(
    interaction: Command.Interaction<Ban>,
    { who, reason = 'No reason given', messages = 0 }: Command.Options<Ban>,
  ) {
    // The audit log says that the bot did it, so add who asked
    await interaction.guild.ban(
      who,
      { deleteMessageSeconds: messages },
      `${interaction.user.username}: ${reason}`,
    );
    await interaction.reply({
      content: `Banned **${who.username}**: ${reason}`,
      allowedMentions: { parse: [] },
    });
  }
}
