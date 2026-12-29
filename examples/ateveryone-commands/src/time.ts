import { Command, StringOption } from 'ateveryone';
import { MessageFlags } from 'discord-api-types/v10';

const zones = Intl.supportedValuesOf('timeZone');

export class Time extends Command {
  name = 'time';
  description = 'See the time somewhere else';
  override options = {
    zone: new StringOption({
      description: 'Which time zone',
      required: true,
      autocomplete: (_, typed) =>
        zones.filter((zone) => zone.toLowerCase().includes(typed.toLowerCase())),
    }),
  };

  async run(interaction: Command.Interaction<Time>, { zone }: Command.Options<Time>) {
    // Autocomplete only suggests, so anything can be sent
    if (!zones.includes(zone)) {
      await interaction.reply({
        content: 'I do not know that time zone',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const time = new Date().toLocaleTimeString('en-GB', { timeZone: zone, timeStyle: 'short' });
    await interaction.reply(`It is ${time} in ${zone}`);
  }
}
