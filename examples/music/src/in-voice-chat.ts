import { type GuildOnly, Middleware } from 'ateveryone';
import { GuildVoicedChannel, type RepliableInteraction } from 'atsomeone';
import { MessageFlags } from 'discord-api-types/v10';
import { queues } from './queue.ts';

/** Requires the user to join this voice channel and the bot to be free or playing here. */
export class InVoiceChat extends Middleware<GuildOnly.Proof & { channel: GuildVoicedChannel }> {
  async run(interaction: RepliableInteraction, next: Middleware.Next) {
    const { guild, channel, member } = interaction;
    const playingIn = guild && queues.get(guild.id)?.channel;

    let problem: string | undefined;
    if (!(channel instanceof GuildVoicedChannel))
      problem = 'Join a voice channel and use its text chat.';
    else if (member?.voice?.channelId !== channel.id) problem = `Join ${channel} first.`;
    else if (playingIn && playingIn.id !== channel.id)
      problem = `I'm already playing in ${playingIn}.`;
    if (!problem) return next();

    await interaction.reply({ content: problem, flags: MessageFlags.Ephemeral });
  }
}
