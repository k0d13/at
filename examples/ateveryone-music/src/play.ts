import { Command, StringOption } from 'ateveryone';
import { InteractionContextType } from 'discord-api-types/v10';
import { find, getTrending, searchTracks } from './audius.ts';
import { Loop, Pause, Shuffle, SkipSong, StopMusic } from './controls.ts';
import { InVoiceChat } from './in-voice-chat.ts';
import { Queue, queues } from './queue.ts';
import { Widget } from './widget.ts';

export class Play extends Command {
  name = 'play';
  description = 'Play a song in the voice channel you are in';
  override contexts = [InteractionContextType.Guild];
  override middlewares = [InVoiceChat];
  // Those of the widget, which this sends
  override actions = [Pause, SkipSong, Shuffle, Loop, StopMusic];
  override options = {
    song: new StringOption({
      description: 'What to search for, or a link to a song, album or playlist on Audius',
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
      await interaction.editReply('I could not find that on Audius');
      return;
    }

    const connection = await channel.join().catch(console.error);
    if (!connection) {
      await interaction.editReply('I could not join, check that I can connect and speak here');
      return;
    }

    let queue = queues.get(guild.id);
    if (!queue) {
      queue = new Queue(channel, connection);
      new Widget(queue);
    }
    queue.add(found.tracks, interaction.user);

    const { title, user, tracks } = found;
    const what = `**${title}** by ${user.name}${tracks.length === 1 ? '' : `, ${tracks.length} songs`}`;
    const position = queue.songs.length - tracks.length;
    await interaction.editReply({
      content: position ? `Added ${what}, number ${position} in the queue` : `Playing ${what}`,
      // Titles are from anyone, and could have @everyone in them
      allowedMentions: { parse: [] },
    });
  }
}
