import { Command, IntegerOption, UserOption } from 'ateveryone';
import { InteractionContextType, MessageFlags, PermissionFlagsBits } from 'discord-api-types/v10';
import { BotCan, UserCan } from './permissions.ts';

export class Purge extends Command {
  name = 'purge';
  description = 'Delete the last messages in this channel';
  override contexts = [InteractionContextType.Guild];
  override defaultMemberPermissions = PermissionFlagsBits.ManageMessages;
  override middlewares = [
    UserCan.with(PermissionFlagsBits.ManageMessages),
    BotCan.with(
      PermissionFlagsBits.ViewChannel |
        PermissionFlagsBits.ManageMessages |
        PermissionFlagsBits.ReadMessageHistory,
    ),
  ];
  override options = {
    amount: new IntegerOption({
      description: 'How many to delete',
      required: true,
      minValue: 1,
      maxValue: 100,
    }),
    from: new UserOption({ description: 'Only from this person, in the last 100 messages' }),
  };

  async run(interaction: Command.Interaction<Purge>, { amount, from }: Command.Options<Purge>) {
    const { channel, user } = interaction;
    if (!channel) return;

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const messages = await channel.fetchMessages({ limit: 100 });
    // Discord only deletes many at once if they are newer than two weeks, so leave a minute spare
    const oldest = Date.now() - 14 * 86_400_000 + 60_000;
    const found = [...messages.values()]
      .filter(({ author, createdAt, pinned }) => {
        return !pinned && Number(createdAt) > oldest && (!from || author?.id === from.id);
      })
      .slice(0, amount);

    // It also takes no fewer than two
    if (found.length === 1) await found[0]!.delete();
    else if (found.length) await channel.deleteMessages(found, `${user.username} used /purge`);

    await interaction.editReply(
      found.length
        ? `Deleted ${found.length} ${found.length === 1 ? 'message' : 'messages'}`
        : 'There is nothing to delete that is newer than two weeks and not pinned',
    );
  }
}
