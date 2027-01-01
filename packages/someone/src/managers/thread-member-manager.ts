import { Collection } from '@discordjs/collection';
import { makeURLSearchParams } from '@discordjs/rest';
import {
  type RESTGetAPIChannelThreadMembersResult,
  Routes,
  type Snowflake,
} from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import type { ThreadChannel } from '#/structures/channels/thread-channel.js';
import { ThreadMember } from '#/structures/thread-member.js';
import { PartialUser, type User } from '#/structures/user.js';
import { BaseManager } from './base-manager.js';

export namespace ThreadMemberManager {
  export interface FetchOptions {
    /** Include the user's guild profile. */
    withMember?: boolean;
  }

  export interface ListOptions extends FetchOptions {
    /** Only users with IDs after this ID. */
    after?: Snowflake;
    /** Page size up to 100. Pagination includes guild profiles. */
    limit?: number;
  }
}

/** Manages the thread's members. Thread members are never cached. */
export class ThreadMemberManager extends BaseManager {
  readonly #thread: ThreadChannel;

  constructor(thread: ThreadChannel) {
    super(thread.client);
    this.#thread = thread;
  }

  /** Fetches a user's membership in the thread. */
  fetch(user: User.Resolvable, options?: ThreadMemberManager.FetchOptions): Promise<ThreadMember>;
  /** Fetches thread members keyed by user ID. Pagination enables guild profiles on API v10. */
  fetch(options?: ThreadMemberManager.ListOptions): Promise<Collection<Snowflake, ThreadMember>>;
  async fetch(
    target: User.Resolvable | ThreadMemberManager.ListOptions = {},
    { withMember }: ThreadMemberManager.FetchOptions = {},
  ) {
    const { id } = this.#thread;
    if (typeof target === 'string' || target instanceof PartialUser) {
      const user_id = Base['~resolveId'](target);
      const data = await this.client.api.threads.getMember(id, user_id, {
        with_member: withMember,
      });
      return new ThreadMember(this.client, { ...data, user_id }, this.#thread);
    }

    const { after, limit } = target;
    const paginated = after !== undefined || limit !== undefined;
    const query = makeURLSearchParams({
      with_member: paginated || target.withMember,
      after,
      limit,
    });
    const members = (await this.client.rest.get(Routes.threadMembers(id), {
      query,
    })) as RESTGetAPIChannelThreadMembersResult;
    return new Collection(
      members.map((data) => {
        const user_id = data.user_id ?? data.member?.user.id ?? this.client.user.id;
        return [user_id, new ThreadMember(this.client, { ...data, user_id }, this.#thread)];
      }),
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
