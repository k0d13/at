import { Button, Modal, TextField } from 'ateveryone';
import { GuildTextChannel, ThreadChannel } from 'atsomeone';
import {
  ButtonStyle,
  ChannelType,
  ComponentType,
  MessageFlags,
  TextInputStyle,
} from 'discord-api-types/v10';
import { say } from './i18n.ts';

export class OpenTicket extends Button {
  id = 'open-ticket';
  label = say`Open a ticket`;
  override style = ButtonStyle.Primary;
  override state = { staff: String };
  override actions = [TicketForm];

  async run(interaction: Button.Interaction<OpenTicket>, { staff }: Button.State<OpenTicket>) {
    await interaction.showModal(TicketForm.with({ staff }));
  }
}

export class TicketForm extends Modal {
  id = 'ticket-form';
  title = say`Open a ticket`;
  override state = { staff: String };
  override actions = [CloseTicket];
  fields = {
    subject: new TextField({ label: say`What is it about?`, maxLength: 80 }),
    details: new TextField({
      label: say`What happened?`,
      style: TextInputStyle.Paragraph,
      maxLength: 2000,
    }),
  };

  async run(
    interaction: Modal.Interaction<TicketForm>,
    { subject, details }: Modal.Fields<TicketForm>,
    { staff }: Modal.State<TicketForm>,
  ) {
    const { channel, user } = interaction;
    const role = `<@&${staff}>`;
    if (!(channel instanceof GuildTextChannel)) return;

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const thread = await channel.startThread({
      // So that staff can tell whose is whose from the list, in at most 100 letters
      name: `${user.username}: ${subject}`.slice(0, 100),
      type: ChannelType.PrivateThread,
      invitable: false,
    });
    await thread.addMember(user);
    await thread.send({
      flags: MessageFlags.IsComponentsV2,
      components: [
        {
          type: ComponentType.TextDisplay,
          content: say`Thanks ${user}, someone from ${role} will be with you soon`,
        },
        {
          type: ComponentType.Container,
          components: [
            { type: ComponentType.TextDisplay, content: `### ${subject}` },
            { type: ComponentType.TextDisplay, content: details },
          ],
        },
        { type: ComponentType.ActionRow, components: [CloseTicket.with()] },
      ],
      // Mentioning the staff adds them. Nobody else, whatever the details say
      allowedMentions: { users: [user.id], roles: [staff] },
    });

    await interaction.editReply(say`Your ticket is ${thread}`);
  }
}

export class CloseTicket extends Button {
  id = 'close-ticket';
  label = say`Close`;
  override style = ButtonStyle.Danger;

  async run(interaction: Button.Interaction<CloseTicket>) {
    const { channel, message, user } = interaction;
    if (!(channel instanceof ThreadChannel)) return;

    const [, ticket] = message.components ?? [];
    await interaction.update({
      components: [
        { type: ComponentType.TextDisplay, content: say`Closed by ${user}` },
        ...(ticket ? [ticket] : []),
      ],
      allowedMentions: { parse: [] },
    });
    // Last, as a message would open it again
    await channel.edit({ archived: true, locked: true });
  }
}
