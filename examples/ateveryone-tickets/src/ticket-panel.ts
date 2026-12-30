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
  description = say`Put a button here for people to ask for help`;
  override contexts = [InteractionContextType.Guild];
  override defaultMemberPermissions = PermissionFlagsBits.ManageGuild;
  override middlewares = [ManagersOnly, BotCanOpenTickets];
  override actions = [OpenTicket];
  override options = {
    staff: new RoleOption({
      name: say`staff`,
      description: say`Who to call to each ticket`,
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
        content: say`Use this in a text channel`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Mentioning them is what adds them to a ticket
    if (!staff.mentionable && !appPermissions.has(PermissionFlagsBits.MentionEveryone)) {
      await interaction.reply({
        content: say`I cannot mention ${staff}, so let anyone mention it in its settings first`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Everyone reads the panel, so it is in the language of the server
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
                content: say`Need help? Open a ticket to talk to the staff in private`,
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
    await interaction.reply({ content: say`It is ready`, flags: MessageFlags.Ephemeral });
  }
}
