import { Command } from 'ateveryone';

export class Stop extends Command {
  name = 'stop';
  description = 'Leave the voice channel';

  async run(interaction: Command.Interaction<Stop>) {
    const connection = interaction.guild?.voiceConnection;
    connection?.destroy();
    await interaction.reply(connection ? 'Stopped' : 'Nothing is playing');
  }
}
