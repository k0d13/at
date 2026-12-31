import type { ThreadChannelType } from 'discord-api-types/v10';
import { ThreadMemberManager } from '#/managers/thread-member-manager.js';
import { Payload } from '#/utils/payload.js';
import type { BaseChannel } from './base-channel.js';
import type { Channel } from './channel.js';
import { TextChannel } from './text-channel.js';

/** A thread, including a forum post. */
export class ThreadChannel extends TextChannel<ThreadChannelType> {
  get members(): ThreadMemberManager {
    return this['~keep']('members', new ThreadMemberManager(this));
  }

  /** Slowmode interval in seconds between messages from the same user. */
  get slowmode() {
    return this['~data'].rate_limit_per_user;
  }
  get threadMetadata() {
    return Payload.read(this['~data'].thread_metadata);
  }
  get ownerId() {
    return this['~data'].owner_id;
  }

  /** Number of messages, excluding the first message and deleted ones. */
  get messageCount() {
    return this['~data'].message_count;
  }

  /** Number of messages ever sent, including deleted ones. */
  get totalMessagesSent() {
    return this['~data'].total_message_sent;
  }

  /** Approximate number of members. Discord stops counting at 50. */
  get memberCount() {
    return this['~data'].member_count;
  }

  /** Tags applied to this forum post. */
  get appliedTagIds() {
    return this['~data'].applied_tags;
  }

  get parentId() {
    return this['~data'].parent_id ?? undefined;
  }
  get parent(): Channel.Threaded | BaseChannel<undefined> | undefined {
    const { parentId: id, guildId: guild_id } = this;
    if (!id) return undefined;
    return this.client.channels['~get']<Channel.Threaded>({ id, guild_id });
  }

  override async '~fetchPermitting'(): Promise<BaseChannel> {
    const { parent } = this;
    if (parent) return parent['~fetchPermitting']();
    return super['~fetchPermitting']();
  }

  /** Joins the thread as the bot. */
  async join() {
    await this.client.api.threads.join(this.id);
  }

  /** Removes the bot from the thread. */
  async leave() {
    await this.client.api.threads.leave(this.id);
  }
}
