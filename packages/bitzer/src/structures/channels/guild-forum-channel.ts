import type { StartForumThreadOptions } from '@discordjs/core/http-only';
import type { ChannelType } from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { Message } from '../message.js';
import { GuildThreadedChannel } from './guild-threaded-channel.js';
import type { ThreadChannel } from './thread-channel.js';

export namespace GuildForumChannel {
  /** A new post: the thread and its first message. */
  export type PostOptions = Payload.Body<Omit<StartForumThreadOptions, 'message'>> & {
    message: Message.With<StartForumThreadOptions['message']>;
  };
}

/** A forum channel, which only has threads, its posts. */
export class GuildForumChannel<
  Type extends ChannelType.GuildForum | ChannelType.GuildMedia = ChannelType.GuildForum,
> extends GuildThreadedChannel<Type> {
  get availableTags() {
    return Payload.read(this['~data'].available_tags);
  }

  /**
   * Create a post.
   *
   * @param reason Shown in the audit log
   */
  async createPost(
    { message, ...options }: GuildForumChannel.PostOptions,
    reason?: string,
  ): Promise<ThreadChannel> {
    const data = await this.client.api.channels.createForumThread(
      this.id,
      {
        ...Payload.write<Omit<StartForumThreadOptions, 'message'>>(options),
        message: Message['~body']<StartForumThreadOptions['message']>(message),
      },
      { reason },
    );
    return this.client.channels['~add'](data) as ThreadChannel;
  }
}
