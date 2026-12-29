import { Collection } from '@discordjs/collection';
import type { ChannelType, Snowflake } from 'discord-api-types/v10';
import type { Channel } from './channel.js';
import { GuildChildChannel } from './guild-child-channel.js';
import type { ThreadChannel } from './thread-channel.js';

export namespace GuildThreadedChannel {
  /** Which archived threads to get. */
  export interface ArchivedThreadsOptions {
    /** Get private threads instead of public ones */
    private?: boolean;
    /** Only threads archived before this */
    before?: Date;
    /** The most to get, up to 100 */
    limit?: number;
  }

  /** Which of the archived threads the client is in to get. */
  export interface JoinedThreadsOptions {
    /** Only threads with an id before this */
    before?: Snowflake;
    /** The most to get, up to 100 */
    limit?: number;
  }
}

/** Any channel that can have threads in it. */
export abstract class GuildThreadedChannel<
  Type extends ChannelType = ChannelType,
> extends GuildChildChannel<Type> {
  get topic() {
    return this['~data'].topic ?? undefined;
  }

  /**
   * Fetch archived threads, by id, from the last archived.
   *
   * Discord gives at most 100 at a time.
   */
  async fetchArchivedThreads({
    private: isPrivate,
    before,
    limit,
  }: GuildThreadedChannel.ArchivedThreadsOptions = {}) {
    const { threads } = await this.client.api.channels //
      .getArchivedThreads(this.id, isPrivate ? 'private' : 'public', {
        before: before?.toISOString(),
        limit,
      });

    return new Collection(
      threads.map((data) => {
        return [data.id, this.client.channels['~add'](data as Channel.Data) as ThreadChannel];
      }),
    );
  }

  /**
   * Fetch the private archived threads the client is in, by id, from the newest.
   *
   * Unlike the rest of the private ones, this does not need permission to manage threads.
   */
  async fetchJoinedArchivedThreads(options: GuildThreadedChannel.JoinedThreadsOptions = {}) {
    const { threads } = await this.client.api.channels //
      .getJoinedPrivateArchivedThreads(this.id, options);

    return new Collection(
      threads.map((data) => {
        return [data.id, this.client.channels['~add'](data as Channel.Data) as ThreadChannel];
      }),
    );
  }
}
