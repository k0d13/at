import { Middleware } from 'ateveryone';
import type { GuildMember, PartialGuildMember, RepliableInteraction } from 'atsomeone';
import { MessageFlags } from 'discord-api-types/v10';

/** Both the moderator and the bot must outrank the target member. */
export class Outranks extends Middleware {
  async run(interaction: RepliableInteraction, next: Middleware.Next) {
    // Both context menu and chat input commands can target users who have left the server
    let target: GuildMember | PartialGuildMember | undefined;
    if (interaction.isUserCommand()) target = interaction.targetMember;
    if (interaction.isChatInputCommand()) target = interaction.options.getMember('who');

    const { member } = interaction;
    if (!member || !target) return next();

    const guild = await member.guild.fetch();
    const bot = await guild.members.fetchMe();

    let problem: string | undefined;
    if (target.id === member.id) problem = "You can't target yourself.";
    else if (target.id === bot.id) problem = "You can't target me.";
    else if (target.id === guild.ownerId)
      problem = `${target} owns this server and can't be moderated.`;
    else if (!(await member.outranks(target)))
      problem = `Your highest role must be above ${target}'s highest role.`;
    else if (!(await bot.outranks(target)))
      problem = `My highest role must be above ${target}'s highest role.`;
    if (!problem) return next();

    await interaction.reply({ content: problem, flags: MessageFlags.Ephemeral });
  }
}
