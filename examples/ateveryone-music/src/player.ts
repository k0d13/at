// For action rows to take actions
import 'ateveryone/builders';
import { type ButtonBuilder, ContainerBuilder } from '@discordjs/builders';
import { View } from 'ateveryone';
import { ButtonStyle, MessageFlags } from 'discord-api-types/v10';
import { Loop, Pause, Shuffle, SkipSong, StopMusic } from './controls.ts';
import { queues } from './queue.ts';

/** What is playing, with buttons to control it. */
export class Player extends View {
  id = 'player';
  override state = { guild: String };
  override actions = [Pause, SkipSong, Shuffle, Loop, StopMusic];

  async render({ guild }: View.State<Player>) {
    const queue = queues.get(guild);
    const [song, ...next] = queue?.songs ?? [];
    // The music can end just before this
    if (!queue || !song) return;

    const { track, addedBy } = song;
    const container = new ContainerBuilder();
    const artwork = track.artwork?.['480x480'];
    const details = [
      `### ${track.title}`,
      `by ${track.user.name} on [Audius](https://audius.co${track.permalink})`,
      `-# ${queue.countdown}, added by ${addedBy}, ${next.length} more in the queue`,
    ].join('\n');

    // A section always needs something beside it
    if (artwork)
      container.addSectionComponents((section) =>
        section
          .addTextDisplayComponents((text) => text.setContent(details))
          .setThumbnailAccessory((thumbnail) => thumbnail.setURL(artwork)),
      );
    else container.addTextDisplayComponents((text) => text.setContent(details));

    container.addActionRowComponents<ButtonBuilder>((row) =>
      row.addComponents(
        Pause.with({}, { emoji: { name: queue.isPaused ? '▶️' : '⏸️' } }),
        SkipSong.with(),
        Shuffle.with({}, { disabled: next.length < 2 }),
        Loop.with(
          {},
          {
            emoji: { name: queue.loop === 'song' ? '🔂' : '🔁' },
            style: queue.loop === 'off' ? ButtonStyle.Secondary : ButtonStyle.Success,
          },
        ),
        StopMusic.with(),
      ),
    );

    return {
      flags: [MessageFlags.IsComponentsV2, MessageFlags.SuppressNotifications],
      components: [container],
      // Titles are from anyone, and could have @everyone in them
      allowedMentions: { parse: [] },
    };
  }
}
