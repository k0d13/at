import { Command, IntegerOption } from 'ateveryone';
import { InteractionContextType, PermissionFlagsBits } from 'discord-api-types/v10';
import { BotCan, UserCan } from '../middlewares/permissions.ts';

export class Slowmode extends Command {
  name = 'slowmode';
  description = 'Set the slowmode delay for this channel';
  override contexts = [InteractionContextType.Guild];
  override defaultMemberPermissions = PermissionFlagsBits.ManageChannels;
  override middlewares = [
    UserCan.with(PermissionFlagsBits.ManageChannels),
    BotCan.with(PermissionFlagsBits.ManageChannels),
  ];
  override options = {
    seconds: new IntegerOption({
      description: 'Seconds between messages (0 to disable slowmode)',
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
    await interaction.reply(
      seconds
        ? `Slowmode set to ${seconds} second${seconds === 1 ? '' : 's'}.`
        : 'Slowmode disabled.',
    );
  }
}
