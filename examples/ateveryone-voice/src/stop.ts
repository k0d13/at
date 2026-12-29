import { Voice } from '@atsomeone/gateway/voice';
import { Command } from 'ateveryone';

export class Stop extends Command {
  name = 'stop';
  description = 'Leave the voice channel';

  async run(interaction: Command.Interaction<Stop>) {
    const connection = interaction.guild && interaction.client.plugin(Voice).get(interaction.guild);
    connection?.destroy();
    await interaction.reply(connection ? 'Stopped' : 'Nothing is playing');
  }
}
