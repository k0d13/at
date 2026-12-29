import { Collection } from '@discordjs/collection';
import type { ChannelType } from 'discord-api-types/v10';
import type { Channel } from './channel.js';
import { GuildChildChannel } from './guild-child-channel.js';
import type { ThreadChannel } from './thread-channel.js';

export namespace GuildThreadedChannel {
  export interface ArchivedThreadsOptions {
    private?: boolean;
    before?: Date;
    limit?: number;
  }
}

// Any that can have threads in it
export abstract class GuildThreadedChannel<
  Type extends ChannelType = ChannelType,
> extends GuildChildChannel<Type> {
  get topic() {
    return this['~data'].topic ?? undefined;
  }

  // Up to 100 at a time, from the last archived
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
}
