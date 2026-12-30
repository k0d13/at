import { Modal, StringSelectField, TextField, UserCommand } from 'ateveryone';
import type { User } from 'atsomeone';
import { InteractionContextType, MessageFlags, PermissionFlagsBits } from 'discord-api-types/v10';
import { Outranks } from './outranks.ts';
import { BotCan, UserCan } from './permissions.ts';

export class TimeOut extends UserCommand {
  name = 'Time out';
  override contexts = [InteractionContextType.Guild];
  override defaultMemberPermissions = PermissionFlagsBits.ModerateMembers;
  override middlewares = [
    UserCan.with(PermissionFlagsBits.ModerateMembers),
    BotCan.with(PermissionFlagsBits.ModerateMembers),
    Outranks,
  ];
  override actions = [TimeOutForm];

  async run(interaction: UserCommand.Interaction<TimeOut>, user: User) {
    if (!interaction.targetMember) {
      await interaction.reply({ content: `${user} is not here`, flags: MessageFlags.Ephemeral });
      return;
    }

    await interaction.showModal(
      TimeOutForm.with({ userId: user.id }, { title: `Time out ${user.username}` }),
    );
  }
}

export class TimeOutForm extends Modal {
  id = 'time-out';
  title = 'Time out';
  override state = { userId: String };
  // Those of the command are not run for what it sends
  override middlewares = [UserCan.with(PermissionFlagsBits.ModerateMembers)];
  fields = {
    minutes: new StringSelectField({
      label: 'How long',
      choices: [
        { label: '10 minutes', value: '10' },
        { label: '1 hour', value: '60' },
        { label: '1 day', value: '1440' },
        { label: '1 week', value: '10080' },
        { label: 'End it now', value: '0' },
      ],
    }),
    reason: new TextField({ label: 'Reason', required: false, maxLength: 400 }),
  };

  async run(
    interaction: Modal.Interaction<TimeOutForm>,
    { minutes, reason }: Modal.Fields<TimeOutForm>,
    { userId }: Modal.State<TimeOutForm>,
  ) {
    const length = Number(minutes[0]) * 60_000;
    const until = length ? new Date(Date.now() + length) : null;
    const why = reason || 'No reason given';

    const guild = await interaction.guild.fetch();
    const member = await guild.members.fetch(userId);
    await member.timeout(until, `${interaction.user.username}: ${why}`);

    await interaction.reply({
      content: until
        ? `Timed out **${member.user.username}**, until <t:${Math.floor(Number(until) / 1000)}:f>: ${why}`
        : `**${member.user.username}** can talk again`,
      allowedMentions: { parse: [] },
    });
  }
}
