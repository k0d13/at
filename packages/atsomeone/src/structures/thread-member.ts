import type { APIThreadMember } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { ThreadMemberFlagsBitField } from '#/utils/bit-fields/thread-member-flags-bit-field.js';
import { Base } from './base.js';
import type { ThreadChannel } from './channels/thread-channel.js';
import { PartialGuildMember } from './guild-member.js';

export namespace PartialThreadMember {
  /** Partial thread member payload with a required user ID. */
  export type Data = Partial<APIThreadMember> & Required<Pick<APIThreadMember, 'user_id'>>;
}

/** A thread member with limited data, such as someone who left the thread. */
export class PartialThreadMember<
  Data extends PartialThreadMember.Data = PartialThreadMember.Data,
> extends Base<Data> {
  readonly thread: ThreadChannel;

  constructor(client: Client, data: Data, thread: ThreadChannel) {
    super(client, data);
    this.thread = thread;
  }

  get id() {
    return this['~data'].user_id;
  }
  override toString() {
    return this.user.toString();
  }

  get user() {
    return this.client.users['~get'](this['~data'].member?.user ?? { id: this.id });
  }

  /** The user's guild membership, or `undefined` if the thread's guild is unknown. */
  get member() {
    const { id } = this;
    const { guild } = this.thread;
    if (!guild) return undefined;

    const data = this['~data'].member ?? { user: { id } };
    return guild.members.cache.get(id) ?? new PartialGuildMember(this.client, data, guild);
  }

  override complete(): this is ThreadMember {
    return this instanceof ThreadMember;
  }

  /** Fetches the complete thread member. */
  async fetch(): Promise<ThreadMember> {
    return this.thread.members.fetch(this.id);
  }

  /** Removes the user from the thread. */
  async remove() {
    await this.thread.members.remove(this.id);
  }
}

export namespace ThreadMember {
  /** Discord thread member payload with a required user ID. */
  export type Data = APIThreadMember & Required<Pick<APIThreadMember, 'user_id'>>;
}

/** A user's membership in a thread. */
export class ThreadMember extends PartialThreadMember<ThreadMember.Data> {
  get joinedAt() {
    return new Date(this['~data'].join_timestamp);
  }

  /** Thread member flags, such as the notification setting. */
  get flags() {
    return new ThreadMemberFlagsBitField(this['~data'].flags);
  }

  override async fetch() {
    const data = await this.client.api.threads.getMember(this.thread.id, this.id);
    this['~patch'](data);
    return this;
  }
}
