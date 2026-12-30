import { Middleware } from 'ateveryone';
import { type Guild, GuildVoicedChannel, type RepliableInteraction } from 'atsomeone';
import { MessageFlags } from 'discord-api-types/v10';
import { queues } from './queue.ts';

/** Only for the chat of the voice channel someone is in, and only if the bot is not in another. */
export class InVoiceChat extends Middleware<{ guild: Guild; channel: GuildVoicedChannel }> {
  async run(interaction: RepliableInteraction, next: Middleware.Next) {
    const { guild, channel, user } = interaction;
    const state = guild?.complete() ? guild.voiceStates.cache.get(user.id) : undefined;
    const playingIn = guild && queues.get(guild.id)?.channel;

    let problem: string | undefined;
    if (!(channel instanceof GuildVoicedChannel))
      problem = 'Use this in the chat of a voice channel';
    else if (state?.channel?.id !== channel.id) problem = `Join ${channel} first`;
    else if (playingIn && playingIn.id !== channel.id) problem = `I am playing in ${playingIn}`;
    if (!problem) return next();

    await interaction.reply({ content: problem, flags: MessageFlags.Ephemeral });
  }
}
