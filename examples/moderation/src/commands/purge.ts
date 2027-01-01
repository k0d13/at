import { Command, IntegerOption, UserOption } from 'ateveryone';
import { InteractionContextType, MessageFlags, PermissionFlagsBits } from 'discord-api-types/v10';
import { BotCan, UserCan } from '../middlewares/permissions.ts';

export class Purge extends Command {
  name = 'purge';
  description = 'Delete recent unpinned messages in this channel';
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
      description: 'Maximum number of messages to delete (1–100)',
      required: true,
      minValue: 1,
      maxValue: 100,
    }),
    from: new UserOption({
      description: "Only delete this user's messages from the last 100 in this channel",
    }),
  };

  async run(interaction: Command.Interaction<Purge>, { amount, from }: Command.Options<Purge>) {
    const { channel, user } = interaction;
    if (!channel) return;

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const messages = await channel.messages.fetch({ limit: 100 });
    // Leave a minute of margin before Discord's two-week bulk deletion limit
    const oldest = Date.now() - 14 * 86_400_000 + 60_000;
    const found = [...messages.values()]
      .filter(({ author, createdAt, pinned }) => {
        return !pinned && Number(createdAt) > oldest && (!from || author?.id === from.id);
      })
      .slice(0, amount);

    // Bulk deletion requires at least two messages
    if (found.length === 1) await found[0]!.delete();
    else if (found.length) await channel.messages.bulkDelete(found, `${user.username} used /purge`);

    await interaction.editReply(
      found.length
        ? `Deleted ${found.length} ${found.length === 1 ? 'message' : 'messages'}.`
        : 'No matching messages in the last 100. Pinned messages and those over two weeks old are skipped.',
    );
  }
}
