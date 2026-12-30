import type { ChannelType } from 'discord-api-types/v10';
import { ThreadManager } from '#/managers/thread-manager.js';
import { GuildChildChannel } from './guild-child-channel.js';

/** A channel that supports threads. */
export abstract class GuildThreadedChannel<
  Type extends ChannelType = ChannelType,
> extends GuildChildChannel<Type> {
  get topic() {
    return this['~data'].topic ?? undefined;
  }

  get threads(): ThreadManager<Type> {
    return this['~keep']('threads', new ThreadManager(this));
  }
}
