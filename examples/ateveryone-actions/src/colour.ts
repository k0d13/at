import { Button, Command, Modal, StringOption, StringSelect, TextField } from 'ateveryone';
import { ComponentType, MessageFlags } from 'discord-api-types/v10';

export const colours: Record<string, number> = {
  Blurple: 0x5865f2,
  Coral: 0xff7f50,
  Crimson: 0xdc143c,
  Gold: 0xffd700,
  Lavender: 0xb57edc,
  Teal: 0x008080,
};

export class Colour extends Command {
  name = 'colour';
  description = 'Preview a colour';
  override options = {
    name: new StringOption({
      description: 'Which colour',
      required: true,
      choices: Object.keys(colours).map((name) => ({ name, value: name })),
    }),
  };
  override actions = [PickColour, OpenCustom];

  async run(interaction: Command.Interaction<Colour>, { name }: Command.Options<Colour>) {
    const color = colours[name]!;
    await interaction.reply({
      embeds: [{ title: name, color }],
      components: [
        { type: ComponentType.ActionRow, components: [PickColour.with()] },
        { type: ComponentType.ActionRow, components: [OpenCustom.with({ from: color })] },
      ],
    });
  }
}

export class PickColour extends StringSelect {
  id = 'pick-colour';
  override placeholder = 'Try another';
  choices = Object.keys(colours);

  async run(interaction: StringSelect.Interaction<PickColour>, [name]: string[]) {
    const color = colours[name!]!;
    // Sent again, so that the button has the new colour
    await interaction.update({
      embeds: [{ title: name, color }],
      components: [
        { type: ComponentType.ActionRow, components: [PickColour.with()] },
        { type: ComponentType.ActionRow, components: [OpenCustom.with({ from: color })] },
      ],
    });
  }
}

export class OpenCustom extends Button {
  id = 'open-custom';
  label = 'Use my own';
  override state = { from: Number };
  override actions = [CustomColour];

  async run(interaction: Button.Interaction<OpenCustom>, { from }: Button.State<OpenCustom>) {
    const value = `#${from.toString(16).padStart(6, '0')}`;
    await interaction.showModal(CustomColour.with({}, { fields: { hex: { value } } }));
  }
}

export class CustomColour extends Modal {
  id = 'custom-colour';
  title = 'Use my own colour';
  fields = {
    hex: new TextField({ label: 'Hex code', placeholder: '#5865f2', maxLength: 7 }),
    name: new TextField({ label: 'Name', required: false, maxLength: 50 }),
  };

  async run(
    interaction: Modal.Interaction<CustomColour>,
    { hex, name = hex }: Modal.Fields<CustomColour>,
  ) {
    if (!/^#?[\da-f]{6}$/i.test(hex)) {
      await interaction.reply({ content: 'That is not a hex code', flags: MessageFlags.Ephemeral });
      return;
    }

    const color = Number.parseInt(hex.replace('#', ''), 16);
    await interaction.update({
      embeds: [{ title: name, color }],
      components: [
        { type: ComponentType.ActionRow, components: [PickColour.with()] },
        { type: ComponentType.ActionRow, components: [OpenCustom.with({ from: color })] },
      ],
    });
  }
}
