import { Collection } from '@discordjs/collection';
import type { Snowflake } from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import type { ThreadChannel } from '#/structures/channels/thread-channel.js';
import { ThreadMember } from '#/structures/thread-member.js';
import type { User } from '#/structures/user.js';
import { BaseManager } from './base-manager.js';

/** Manages the thread's members. Thread members are never cached. */
export class ThreadMemberManager extends BaseManager {
  readonly #thread: ThreadChannel;

  constructor(thread: ThreadChannel) {
    super(thread.client);
    this.#thread = thread;
  }

  /** Fetches a user's membership in the thread. */
  fetch(user: User.Resolvable): Promise<ThreadMember>;
  /** Fetches thread members keyed by user ID. */
  fetch(): Promise<Collection<Snowflake, ThreadMember>>;
  async fetch(user?: User.Resolvable) {
    const { threads } = this.client.api;
    if (user !== undefined) {
      const data = await threads.getMember(this.#thread.id, Base['~resolveId'](user));
      return new ThreadMember(this.client, data as ThreadMember.Data, this.#thread);
    }

    const members = (await threads.getAllMembers(this.#thread.id)) as ThreadMember.Data[];
    return new Collection(
      members.map((data) => [data.user_id, new ThreadMember(this.client, data, this.#thread)]),
    );
  }

  /** Adds a user to the thread. Use `thread.join` for the bot. */
  async add(user: User.Resolvable) {
    await this.client.api.threads.addMember(this.#thread.id, Base['~resolveId'](user));
  }

  /** Removes a user from the thread. Use `thread.leave` for the bot. */
  async remove(user: User.Resolvable) {
    await this.client.api.threads.removeMember(this.#thread.id, Base['~resolveId'](user));
  }
}
