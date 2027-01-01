import {
  ActionRowBuilder,
  ButtonBuilder,
  ContainerBuilder,
  LabelBuilder,
  ModalBuilder,
  SlashCommandBuilder,
  TextInputBuilder,
} from '@discordjs/builders';
import { ContainerComponent, type Interaction, PermissionsBitField } from 'atsomeone';
import {
  ButtonStyle,
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  TextInputStyle,
} from 'discord-api-types/v10';

export const suggestCommand = new SlashCommandBuilder()
  .setName('suggest')
  .setDescription('Propose an idea for the server and let members vote')
  .setContexts(InteractionContextType.Guild);

// Add the voting reactions and read the totals when staff make a decision
const needed = new PermissionsBitField(
  PermissionFlagsBits.ViewChannel |
    PermissionFlagsBits.AddReactions |
    PermissionFlagsBits.ReadMessageHistory,
);

export async function onInteraction(interaction: Interaction) {
  if (interaction.isCommand() && interaction.commandName === 'suggest') {
    if (!interaction.appPermissions.has(needed)) {
      await interaction.reply({
        content: `I need ${interaction.appPermissions.missing(needed)} in this channel to post suggestions.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const title = new TextInputBuilder()
      .setCustomId('title')
      .setStyle(TextInputStyle.Short)
      .setMaxLength(100);
    const details = new TextInputBuilder()
      .setCustomId('details')
      .setStyle(TextInputStyle.Paragraph)
      .setMaxLength(2000);

    await interaction.showModal(
      new ModalBuilder()
        .setCustomId('suggestion')
        .setTitle('New suggestion')
        .addLabelComponents(
          new LabelBuilder().setLabel('Suggestion title').setTextInputComponent(title),
          new LabelBuilder()
            .setLabel('How would this help the server?')
            .setTextInputComponent(details),
        ),
    );
  }

  if (interaction.isModalSubmit() && interaction.customId === 'suggestion') {
    const card = new ContainerBuilder()
      .setAccentColor(0x5865f2)
      .addTextDisplayComponents((text) =>
        text.setContent(`### ${interaction.fields.getTextInputValue('title')}`),
      )
      .addTextDisplayComponents((text) =>
        text.setContent(interaction.fields.getTextInputValue('details')),
      )
      .addTextDisplayComponents((text) => text.setContent(`-# Suggested by ${interaction.user}`));
    const approve = new ButtonBuilder()
      .setCustomId('approve')
      .setLabel('Approve')
      .setStyle(ButtonStyle.Success);
    const decline = new ButtonBuilder()
      .setCustomId('decline')
      .setLabel('Decline')
      .setStyle(ButtonStyle.Danger);

    const message = await interaction.reply({
      flags: MessageFlags.IsComponentsV2,
      components: [card, new ActionRowBuilder<ButtonBuilder>().addComponents(approve, decline)],
      // Prevent suggestions from pinging members or roles
      allowedMentions: { parse: [] },
    });
    await message.react('👍');
    await message.react('👎');
  }

  if (interaction.isMessageComponent()) {
    // The buttons are public, so check the moderator's permissions on each click
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
      await interaction.reply({
        content: 'You need Manage Server to approve or decline suggestions.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const reason = new TextInputBuilder()
      .setCustomId('reason')
      .setStyle(TextInputStyle.Paragraph)
      .setMaxLength(500)
      .setRequired(false);

    await interaction.showModal(
      new ModalBuilder()
        .setCustomId(interaction.customId)
        .setTitle(interaction.customId === 'approve' ? 'Approve suggestion' : 'Decline suggestion')
        .addLabelComponents(new LabelBuilder().setLabel('Reason').setTextInputComponent(reason)),
    );
  }

  if (interaction.isModalSubmit() && ['approve', 'decline'].includes(interaction.customId)) {
    // Refresh the vote totals and check for decisions made while the form was open
    const message = await interaction.message?.fetch();
    const [suggestion, buttons] = message?.components ?? [];
    if (!(suggestion instanceof ContainerComponent) || !buttons) {
      await interaction.reply({
        content: 'This suggestion has already been reviewed.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Exclude the bot's initial reaction from each count
    const [yes, no] = ['👍', '👎'].map((emoji) => {
      const reaction = message?.reactions.cache.find((reaction) => reaction.emoji.name === emoji);
      return reaction ? reaction.count - Number(reaction.me) : 0;
    });
    const isApproved = interaction.customId === 'approve';
    const reason = interaction.fields.getTextInputValue('reason');
    const decision = `**${isApproved ? 'Approved' : 'Declined'}** by ${interaction.user} · ${yes} for · ${no} against`;

    // Append the decision to the message to preserve the original suggestion
    const card = new ContainerBuilder(suggestion.toJSON())
      .setAccentColor(isApproved ? 0x57f287 : 0xed4245)
      .addSeparatorComponents((separator) => separator)
      .addTextDisplayComponents((text) =>
        text.setContent(reason ? `${decision}\n${reason}` : decision),
      );
    await interaction.update({ components: [card], allowedMentions: { parse: [] } });
  }
}
