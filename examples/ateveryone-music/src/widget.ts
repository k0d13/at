import type { Message } from 'atsomeone';
import { Player } from './player.ts';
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
      await Player.update(this.#message, { guild: this.#queue.channel.guildId! });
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
    const { channel } = this.#queue;
    this.#message = await Player.send(channel, { guild: channel.guildId! });
  }
}
