import { Command } from 'ateveryone';
import { InteractionContextType } from 'discord-api-types/v10';
import { InVoiceChat } from '../in-voice-chat.ts';
import { queues } from '../queue.ts';

export class Stop extends Command {
  name = 'stop';
  description = 'Stop playback, clear the queue and leave the voice channel';
  override contexts = [InteractionContextType.Guild];
  override middlewares = [InVoiceChat];

  async run(interaction: Command.Interaction<Stop>) {
    const queue = queues.get(interaction.guild.id);
    queue?.stop();
    await interaction.reply(
      queue ? 'Playback stopped and queue cleared.' : 'Nothing is playing right now.',
    );
  }
}
