import { Collection } from '@discordjs/collection';
import type { ChannelType, Snowflake } from 'discord-api-types/v10';
import type { Channel } from './channel.js';
import { GuildChildChannel } from './guild-child-channel.js';
import type { ThreadChannel } from './thread-channel.js';

export namespace GuildThreadedChannel {
  /** Filters and pagination for archived threads. */
  export interface ArchivedThreadsOptions {
    /** Fetch private threads instead of public threads. */
    private?: boolean;
    /** Only threads archived before this date. */
    before?: Date;
    /** Maximum number of threads to return, up to 100. */
    limit?: number;
  }

  /** Pagination for archived private threads the bot has joined. */
  export interface JoinedThreadsOptions {
    /** Only threads with IDs before this ID. */
    before?: Snowflake;
    /** Maximum number of threads to return, up to 100. */
    limit?: number;
  }
}

/** A channel that supports threads. */
export abstract class GuildThreadedChannel<
  Type extends ChannelType = ChannelType,
> extends GuildChildChannel<Type> {
  get topic() {
    return this['~data'].topic ?? undefined;
  }

  /** Fetches up to 100 archived threads keyed by ID, most recently archived first. */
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
   * Fetches archived private threads the bot has joined, keyed by ID, newest first. Does not
   * require Manage Threads.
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
