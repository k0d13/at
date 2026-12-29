import { Collection } from '@discordjs/collection';
import type { Snowflake, ThreadChannelType } from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { Base } from '../base.js';
import { ThreadMember } from '../thread-member.js';
import type { User } from '../user.js';
import type { BaseChannel } from './base-channel.js';
import type { Channel } from './channel.js';
import { TextChannel } from './text-channel.js';

// Posts in a forum are threads too
export class ThreadChannel extends TextChannel<ThreadChannelType> {
  get slowmode() {
    return this['~data'].rate_limit_per_user;
  }
  get threadMetadata() {
    return Payload.read(this['~data'].thread_metadata);
  }
  get ownerId() {
    return this['~data'].owner_id;
  }
  // Of the tags its forum has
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

  async fetchMembers(): Promise<Collection<Snowflake, ThreadMember>> {
    const members = (await this.client.api.threads.getAllMembers(this.id)) as ThreadMember.Data[];
    return new Collection(
      members.map((data) => [data.user_id, new ThreadMember(this.client, data, this)]),
    );
  }

  async join() {
    await this.client.api.threads.join(this.id);
  }
  async leave() {
    await this.client.api.threads.leave(this.id);
  }

  async addMember(user: User.Resolvable) {
    await this.client.api.threads.addMember(this.id, Base['~resolveId'](user));
  }
  async removeMember(user: User.Resolvable) {
    await this.client.api.threads.removeMember(this.id, Base['~resolveId'](user));
  }
}
