import { Task } from '@ateveryone/schedule';
import { Button, Command, IntegerOption, StringOption } from 'ateveryone';
import { ButtonStyle, ComponentType, MessageFlags } from 'discord-api-types/v10';

/** Once, at a time somebody picks. */
export class Remind extends Task {
  id = 'remind';
  override state = { user: String, text: String };

  async run({ user, text }: Task.State<Remind>) {
    const someone = await this.client.users.fetch(user);
    await someone.send(`Remember: ${text}`);
  }
}

export class CancelReminder extends Button {
  id = 'cancel-reminder';
  label = 'Cancel';
  override style = ButtonStyle.Danger as const;
  override state = { reminder: String };

  async run(
    interaction: Button.Interaction<CancelReminder>,
    { reminder }: Button.State<CancelReminder>,
  ) {
    await Remind.cancel(reminder);
    await interaction.update({ content: 'Cancelled', components: [] });
  }
}

export class RemindMe extends Command {
  name = 'remind';
  description = 'Get a message later';
  override actions = [CancelReminder];
  override options = {
    seconds: new IntegerOption({ description: 'In how long', required: true, minValue: 1 }),
    text: new StringOption({ description: 'What about', required: true, maxLength: 500 }),
  };

  async run(
    interaction: Command.Interaction<RemindMe>,
    { seconds, text }: Command.Options<RemindMe>,
  ) {
    const when = new Date(Date.now() + seconds * 1000);
    await Remind.at(when, { user: interaction.user.id, text }, { id: interaction.id });
    await interaction.reply({
      content: `I will message you <t:${Math.ceil(when.getTime() / 1000)}:R>`,
      components: [
        {
          type: ComponentType.ActionRow,
          components: [CancelReminder.with({ reminder: interaction.id })],
        },
      ],
      flags: MessageFlags.Ephemeral,
    });
  }
}
