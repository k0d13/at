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

  /** Minutes of inactivity before new threads are archived, unless they set their own. */
  get defaultAutoArchiveDuration() {
    return this['~data'].default_auto_archive_duration;
  }

  /** Slowmode interval in seconds given to new threads. */
  get defaultThreadSlowmode() {
    return this['~data'].default_thread_rate_limit_per_user;
  }

  get threads(): ThreadManager<Type> {
    return this['~keep']('threads', new ThreadManager(this));
  }
}
