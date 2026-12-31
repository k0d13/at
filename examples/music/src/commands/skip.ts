import { Command } from 'ateveryone';
import { InteractionContextType, MessageFlags } from 'discord-api-types/v10';
import { InVoiceChat } from '../in-voice-chat.ts';
import { queues } from '../queue.ts';

export class Skip extends Command {
  name = 'skip';
  description = 'Skip the current song';
  override contexts = [InteractionContextType.Guild];
  override middlewares = [InVoiceChat];

  async run(interaction: Command.Interaction<Skip>) {
    const queue = queues.get(interaction.guild.id);
    const skipped = queue?.songs[0]?.track;
    if (!queue || !skipped) {
      await interaction.reply({
        content: 'Nothing is playing right now.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    queue.skip();
    const next = queue.songs[0]?.track;
    await interaction.reply({
      content: next
        ? `Skipped **${skipped.title}**. Now playing **${next.title}** by ${next.user.name}.`
        : `Skipped **${skipped.title}**. The queue is empty.`,
      allowedMentions: { parse: [] },
    });
  }
}
