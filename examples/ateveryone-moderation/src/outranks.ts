import { Middleware } from 'ateveryone';
import { CommandInteraction, type RepliableInteraction } from 'atsomeone';
import { MessageFlags } from 'discord-api-types/v10';

/** Only for people whose highest role is above that of who they picked, and if the bot's is too. */
export class Outranks extends Middleware {
  async run(interaction: RepliableInteraction, next: Middleware.Next) {
    if (!(interaction instanceof CommandInteraction)) return next();

    // Right clicked, or picked in an option. Someone who is not in the server has no roles
    const target = interaction.targetMember ?? interaction.options.member('who');
    const { member } = interaction;
    if (!member || !target) return next();

    const guild = await member.guild.fetch();
    const bot = await guild.members.fetchMe();

    let problem: string | undefined;
    if (target.id === member.id) problem = 'You cannot use this on yourself';
    else if (target.id === bot.id) problem = 'You cannot use this on me';
    else if (target.id === guild.ownerId) problem = `${target} owns this server`;
    else if (!(await member.outranks(target))) problem = `${target} has a role as high as yours`;
    else if (!(await bot.outranks(target))) problem = `${target} has a role as high as mine`;
    if (!problem) return next();

    await interaction.reply({ content: problem, flags: MessageFlags.Ephemeral });
  }
}
