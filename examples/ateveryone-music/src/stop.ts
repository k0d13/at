import { Command } from 'ateveryone';
import { InteractionContextType } from 'discord-api-types/v10';
import { InVoiceChat } from './in-voice-chat.ts';
import { queues } from './queue.ts';

export class Stop extends Command {
  name = 'stop';
  description = 'Clear the queue and leave';
  override contexts = [InteractionContextType.Guild];
  override middlewares = [InVoiceChat];

  async run(interaction: Command.Interaction<Stop>) {
    const queue = queues.get(interaction.guild.id);
    queue?.stop();
    await interaction.reply(queue ? 'Stopped' : 'Nothing is playing');
  }
}
