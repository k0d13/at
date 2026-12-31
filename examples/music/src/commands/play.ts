import { Command, StringOption } from 'ateveryone';
import { InteractionContextType } from 'discord-api-types/v10';
import { Player } from '../actions/player.ts';
import { find, getTrending, searchTracks } from '../audius.ts';
import { InVoiceChat } from '../in-voice-chat.ts';
import { Queue, queues } from '../queue.ts';
import { Widget } from '../widget.ts';

export class Play extends Command {
  name = 'play';
  description = 'Play or queue music from Audius in your voice channel';
  override contexts = [InteractionContextType.Guild];
  override middlewares = [InVoiceChat];
  // Register the player controls sent by the widget
  override actions = [Player];
  override options = {
    song: new StringOption({
      description: 'Search Audius or paste a link to a song, album or playlist',
      required: true,
      autocomplete: async (_interaction, typed) => {
        if (typed.startsWith('https://')) return [];

        // Discord drops suggestions after three seconds, and Audius can take longer
        const signal = AbortSignal.timeout(2000);
        const search = typed ? searchTracks(typed, signal) : getTrending(signal);
        const tracks = await search.catch(() => undefined);
        // Offer the typed text instead. Running the command searches for it with a longer limit
        if (!tracks) return typed ? [typed.slice(0, 100)] : [];

        return tracks.map(({ id, title, user }) => ({
          name: `${title} by ${user.name}`.slice(0, 100),
          value: `track:${id}`,
        }));
      },
    }),
  };

  async run(interaction: Command.Interaction<Play>, { song }: Command.Options<Play>) {
    const { guild, channel } = interaction;
    await interaction.deferReply();

    let found: Awaited<ReturnType<typeof find>>;
    try {
      found = await find(song);
    } catch (error) {
      console.error(error);
      await interaction.editReply("Audius isn't responding right now. Try again in a moment.");
      return;
    }

    if (!found?.tracks.length) {
      await interaction.editReply(
        "I couldn't find a playable match on Audius. Try another search or link.",
      );
      return;
    }

    const connection = await channel.join().catch(console.error);
    if (!connection) {
      await interaction.editReply(
        "I couldn't join this channel. Check that I have Connect and Speak permissions.",
      );
      return;
    }

    let queue = queues.get(guild.id);
    if (!queue) {
      queue = new Queue(channel, connection);
      new Widget(queue);
    }
    queue.add(found.tracks, interaction.user);

    const { title, user, tracks } = found;
    const what = `**${title}** by ${user.name}${tracks.length === 1 ? '' : ` (${tracks.length} songs)`}`;
    const position = queue.songs.length - tracks.length;
    await interaction.editReply({
      content: position ? `Queued ${what} at position ${position}.` : `Now playing ${what}`,
      // Track titles can contain mentions. Display them without sending notifications
      allowedMentions: { parse: [] },
    });
  }
}
