import type { APIThreadMember } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Base } from './base.js';
import type { ThreadChannel } from './channels/thread-channel.js';

export namespace ThreadMember {
  export type Data = APIThreadMember & Required<Pick<APIThreadMember, 'user_id'>>;
}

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

  complete() {
    return true;
  }

  async fetch() {
    const data = await this.client.api.threads.getMember(this.thread.id, this.id);
    this['~patch'](data);
    return this;
  }

  async remove() {
    await this.thread.removeMember(this.id);
  }
}
