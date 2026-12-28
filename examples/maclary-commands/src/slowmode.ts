import { PermissionFlagsBits } from 'discord-api-types/v10';
import { BotPermissions, Command, IntegerOption, UserPermissions } from 'maclary';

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
  override preconditions = [
    UserPermissions.with(PermissionFlagsBits.ManageChannels),
    BotPermissions.with(PermissionFlagsBits.ManageChannels),
  ];

  async run(interaction: Command.Interaction<Slowmode>, { seconds }: Command.Options<Slowmode>) {
    await interaction.channel?.edit({ rateLimitPerUser: seconds });
    await interaction.reply(seconds ? `Slowmode is now ${seconds} seconds` : 'Slowmode is now off');
  }
}
