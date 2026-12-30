import { Command, StringOption } from 'ateveryone';
import { InteractionContextType } from 'discord-api-types/v10';
import { find, getTrending, searchTracks } from './audius.ts';
import { InVoiceChat } from './in-voice-chat.ts';
import { Player } from './player.ts';
import { Queue, queues } from './queue.ts';
import { Widget } from './widget.ts';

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

        const tracks = await (typed ? searchTracks(typed) : getTrending());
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
    const found = await find(song);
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
