import {
  ActionRowBuilder,
  ButtonBuilder,
  LabelBuilder,
  ModalBuilder,
  SlashCommandBuilder,
  TextInputBuilder,
} from '@discordjs/builders';
import type { Interaction } from 'atsomeone';
import {
  ApplicationCommandOptionType,
  ButtonStyle,
  MessageFlags,
  TextInputStyle,
} from 'discord-api-types/v10';

const colours: Record<string, number> = {
  Blurple: 0x5865f2,
  Coral: 0xff7f50,
  Crimson: 0xdc143c,
  Gold: 0xffd700,
  Lavender: 0xb57edc,
  Teal: 0x008080,
};

export const colourCommand = new SlashCommandBuilder()
  .setName('colour')
  .setDescription('Preview a colour')
  .addStringOption((option) =>
    option.setName('name').setDescription('Which colour').setRequired(true).setAutocomplete(true),
  );

export async function onInteraction(interaction: Interaction) {
  if (interaction.isAutocomplete()) {
    const typed = String(interaction.options.focused?.value ?? '').toLowerCase();
    const names = Object.keys(colours).filter((name) => name.toLowerCase().includes(typed));
    await interaction.respond(names.map((name) => ({ name, value: name })));
  }

  if (interaction.isCommand() && interaction.commandName === 'colour') {
    // Deferred, to show the reply being edited in later
    await interaction.deferReply();
    const name = interaction.options.get('name', ApplicationCommandOptionType.String, true);
    // Autocomplete only suggests, so anything can be sent
    if (!Object.hasOwn(colours, name)) {
      await interaction.editReply('I do not know that colour, pick one from the list');
      return;
    }
    const button = new ButtonBuilder()
      .setCustomId('custom')
      .setLabel('Use my own')
      .setStyle(ButtonStyle.Primary);
    await interaction.editReply({
      embeds: [{ title: name, color: colours[name] }],
      components: [new ActionRowBuilder<ButtonBuilder>().addComponents(button)],
    });
  }

  if (interaction.isComponent()) {
    const hex = new TextInputBuilder()
      .setCustomId('hex')
      .setStyle(TextInputStyle.Short)
      .setPlaceholder('#5865f2');
    const label = new LabelBuilder().setLabel('Hex code').setTextInputComponent(hex);
    await interaction.showModal(
      new ModalBuilder()
        .setCustomId('custom')
        .setTitle('Use my own colour')
        .addLabelComponents(label),
    );
  }

  if (interaction.isModal()) {
    const hex = String(interaction.fields.get('hex')).replace('#', '').toLowerCase();
    if (!/^[\da-f]{6}$/.test(hex)) {
      await interaction.reply({ content: 'That is not a hex code', flags: MessageFlags.Ephemeral });
      return;
    }
    await interaction.update({ embeds: [{ title: `#${hex}`, color: Number.parseInt(hex, 16) }] });
    await interaction.followUp({ content: 'Nice choice', flags: MessageFlags.Ephemeral });
  }
}
