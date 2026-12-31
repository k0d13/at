import type { Message } from 'atsomeone';
import { Player } from './actions/player.ts';
import type { Queue } from './queue.ts';

/** Player widgets keyed by voice channel ID. */
export const widgets = new Map<string, Widget>();

/** Keeps the player at the bottom of the voice channel chat during playback. */
export class Widget {
  readonly #queue: Queue;
  #message: Message | undefined;
  #lastMessageId: string | undefined;
  #timer: NodeJS.Timeout | undefined;
  // Serialise updates so the widget cannot edit a message during deletion
  #work = Promise.resolve();

  constructor(queue: Queue) {
    this.#queue = queue;
    widgets.set(queue.channel.id, this);
    queue.on('change', () => this.#do(() => this.#update()));
  }

  /** Reposts the player below new messages at most once every three seconds. */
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
      await Player.update(this.#message, { guild: this.#queue.channel.guildId! });
      return;
    }

    clearTimeout(this.#timer);
    const message = this.#message;
    this.#message = undefined;
    // Another queue may already have started in this channel
    if (widgets.get(this.#queue.channel.id) === this) widgets.delete(this.#queue.channel.id);
    await message?.delete();
  }

  async #resend() {
    // Avoid reposting when the widget is already the latest message
    const isLast = this.#message?.id === this.#lastMessageId;
    if (isLast || !this.#queue.songs.length) return;

    const old = this.#message;
    await this.#send();
    await old?.delete();
  }

  async #send() {
    const { channel } = this.#queue;
    this.#message = await Player.send(channel, { guild: channel.guildId! });
  }
}
