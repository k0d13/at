import { Command, RoleOption } from 'ateveryone';
import { GuildTextChannel } from 'atsomeone';
import {
  ComponentType,
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
} from 'discord-api-types/v10';
import { catalogue, say, scope } from './i18n.ts';
import { BotCanOpenTickets, ManagersOnly } from './permissions.ts';
import { OpenTicket } from './ticket.ts';

export class TicketPanel extends Command {
  name = say`ticket-panel`;
  description = say`Post a panel where members can open private support tickets`;
  override contexts = [InteractionContextType.Guild];
  override defaultMemberPermissions = PermissionFlagsBits.ManageGuild;
  override middlewares = [ManagersOnly, BotCanOpenTickets];
  override actions = [OpenTicket];
  override options = {
    staff: new RoleOption({
      name: say`staff`,
      description: say`Role to notify when a ticket opens`,
      required: true,
    }),
  };

  async run(
    interaction: Command.Interaction<TicketPanel>,
    { staff }: Command.Options<TicketPanel>,
  ) {
    const { appPermissions, channel, guildLocale } = interaction;
    if (!(channel instanceof GuildTextChannel)) {
      await interaction.reply({
        content: say`Post the ticket panel in a text channel.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Mentioning the staff role adds its members to the private thread
    if (!staff.mentionable && !appPermissions.has(PermissionFlagsBits.MentionEveryone)) {
      await interaction.reply({
        content: say`I can't mention ${staff}. Choose a role I can mention or update its settings.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Use the server locale for the public panel
    const language = catalogue.locale(catalogue.match(guildLocale));
    await scope.run(language, () =>
      channel.send({
        flags: MessageFlags.IsComponentsV2,
        components: [
          {
            type: ComponentType.Container,
            components: [
              {
                type: ComponentType.TextDisplay,
                content: say`Need help? Open a private ticket to talk to the team.`,
              },
              {
                type: ComponentType.ActionRow,
                components: [OpenTicket.with({ staff: staff.id })],
              },
            ],
          },
        ],
      }),
    );
    await interaction.reply({ content: say`Ticket panel posted.`, flags: MessageFlags.Ephemeral });
  }
}
