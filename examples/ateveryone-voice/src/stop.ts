import { Command } from 'ateveryone';
import { InteractionContextType } from 'discord-api-types/v10';

export class Stop extends Command {
  name = 'stop';
  description = 'Leave the voice channel';
  override contexts = [InteractionContextType.Guild];

  async run(interaction: Command.Interaction<Stop>) {
    const connection = interaction.guild?.voiceConnection;
    connection?.destroy();
    await interaction.reply(connection ? 'Stopped' : 'Nothing is playing');
  }
}
