// For action rows to take actions
import 'ateveryone/builders';
import { type ButtonBuilder, ContainerBuilder } from '@discordjs/builders';
import type { Message } from 'atsomeone';
import { ButtonStyle, MessageFlags } from 'discord-api-types/v10';
import { Loop, Pause, Shuffle, SkipSong, StopMusic } from './controls.ts';
import type { Queue } from './queue.ts';

/** The widget in each voice channel, by its id. */
export const widgets = new Map<string, Widget>();

/** Keeps a player as the last message in the chat of a voice channel, until the music ends. */
export class Widget {
  readonly #queue: Queue;
  #message: Message | undefined;
  #lastMessageId: string | undefined;
  #timer: NodeJS.Timeout | undefined;
  // One thing at a time, or it could edit a message it is deleting
  #work = Promise.resolve();

  constructor(queue: Queue) {
    this.#queue = queue;
    widgets.set(queue.channel.id, this);
    queue.on('change', () => this.#do(() => this.#update()));
  }

  /** Move below a new message, at most once every 3 seconds however busy the chat is. */
  moveBelow(messageId: string) {
    this.#lastMessageId = messageId;
    this.#timer ??= setTimeout(() => {
      this.#timer = undefined;
      this.#do(() => this.#resend());
    }, 3000);
  }

  #do(work: () => Promise<void>) {
    this.#work = this.#work.then(work).catch(console.error);
  }

  async #update() {
    if (this.#queue.songs.length) {
      if (!this.#message) return this.#send();
      await this.#message.edit({
        components: [this.#render()],
        allowedMentions: { parse: [] },
      });
      return;
    }

    clearTimeout(this.#timer);
    const message = this.#message;
    this.#message = undefined;
    // Music can have started again in here since
    if (widgets.get(this.#queue.channel.id) === this) widgets.delete(this.#queue.channel.id);
    await message?.delete();
  }

  async #resend() {
    // Its own message is a new one too
    const isLast = this.#message?.id === this.#lastMessageId;
    if (isLast || !this.#queue.songs.length) return;

    const old = this.#message;
    await this.#send();
    await old?.delete();
  }

  async #send() {
    this.#message = await this.#queue.channel.send({
      components: [this.#render()],
      flags: [MessageFlags.IsComponentsV2, MessageFlags.SuppressNotifications],
      // Titles are from anyone, and could have @everyone in them
      allowedMentions: { parse: [] },
    });
  }

  #render() {
    const [song, ...next] = this.#queue.songs;
    const { track, addedBy } = song!;

    const player = new ContainerBuilder();
    const artwork = track.artwork?.['480x480'];
    const details = [
      `### ${track.title}`,
      `by ${track.user.name} on [Audius](https://audius.co${track.permalink})`,
      `-# ${this.#queue.countdown}, added by ${addedBy}, ${next.length} more in the queue`,
    ].join('\n');

    // A section always needs something beside it
    if (artwork)
      player.addSectionComponents((section) =>
        section
          .addTextDisplayComponents((text) => text.setContent(details))
          .setThumbnailAccessory((thumbnail) => thumbnail.setURL(artwork)),
      );
    else player.addTextDisplayComponents((text) => text.setContent(details));

    player.addActionRowComponents<ButtonBuilder>((row) =>
      row.addComponents(
        Pause.with({}, { emoji: { name: this.#queue.isPaused ? '▶️' : '⏸️' } }),
        SkipSong.with(),
        Shuffle.with({}, { disabled: next.length < 2 }),
        Loop.with(
          {},
          {
            emoji: { name: this.#queue.loop === 'song' ? '🔂' : '🔁' },
            style: this.#queue.loop === 'off' ? ButtonStyle.Secondary : ButtonStyle.Success,
          },
        ),
        StopMusic.with(),
      ),
    );

    return player;
  }
}
