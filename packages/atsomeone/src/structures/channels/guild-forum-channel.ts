import type { ChannelType } from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { GuildThreadedChannel } from './guild-threaded-channel.js';

/** A forum channel where each post is a thread. */
export class GuildForumChannel<
  Type extends ChannelType.GuildForum | ChannelType.GuildMedia = ChannelType.GuildForum,
> extends GuildThreadedChannel<Type> {
  get availableTags() {
    return Payload.read(this['~data'].available_tags);
  }
}
