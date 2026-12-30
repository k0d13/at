import { Command, IntegerOption } from 'ateveryone';
import { InteractionContextType, PermissionFlagsBits } from 'discord-api-types/v10';
import { BotCan, UserCan } from './permissions.ts';

export class Slowmode extends Command {
  name = 'slowmode';
  description = 'Make people wait between messages in this channel';
  override contexts = [InteractionContextType.Guild];
  override defaultMemberPermissions = PermissionFlagsBits.ManageChannels;
  override middlewares = [
    UserCan.with(PermissionFlagsBits.ManageChannels),
    BotCan.with(PermissionFlagsBits.ManageChannels),
  ];
  override options = {
    seconds: new IntegerOption({
      description: 'How long to wait, or 0 to turn it off',
      required: true,
      minValue: 0,
      maxValue: 21_600,
    }),
  };

  async run(interaction: Command.Interaction<Slowmode>, { seconds }: Command.Options<Slowmode>) {
    await interaction.channel?.edit(
      { rateLimitPerUser: seconds },
      `${interaction.user.username} used /slowmode`,
    );
    await interaction.reply(seconds ? `Slowmode is now ${seconds} seconds` : 'Slowmode is now off');
  }
}
