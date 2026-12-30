import type { APIThreadMember } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Base } from './base.js';
import type { ThreadChannel } from './channels/thread-channel.js';

export namespace ThreadMember {
  /** Discord thread member payload with a required user ID. */
  export type Data = APIThreadMember & Required<Pick<APIThreadMember, 'user_id'>>;
}

/** A user's membership in a thread. */
export class ThreadMember extends Base<ThreadMember.Data> {
  readonly thread: ThreadChannel;

  constructor(client: Client, data: ThreadMember.Data, thread: ThreadChannel) {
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
    return this.client.users['~get']({ id: this.id });
  }
  get joinedAt() {
    return new Date(this['~data'].join_timestamp);
  }

  /** Fetches the latest thread membership data. */
  async fetch() {
    const data = await this.client.api.threads.getMember(this.thread.id, this.id);
    this['~patch'](data);
    return this;
  }

  /** Removes the user from the thread. */
  async remove() {
    await this.thread.members.remove(this.id);
  }
}
