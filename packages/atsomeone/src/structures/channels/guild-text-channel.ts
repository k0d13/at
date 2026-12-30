import type { ChannelType, RESTPostAPIChannelThreadsJSONBody } from 'discord-api-types/v10';
import { Mixin } from '#/utils/mixin.js';
import { Payload } from '#/utils/payload.js';
import { GuildThreadedChannel } from './guild-threaded-channel.js';
import { TextChannel } from './text-channel.js';
import type { ThreadChannel } from './thread-channel.js';

export namespace GuildTextChannel {
  /** Options for creating a standalone thread. */
  export type ThreadOptions = Payload.Write<RESTPostAPIChannelThreadsJSONBody>;
}

/** A text channel in a guild. */
export class GuildTextChannel<
  Type extends ChannelType.GuildText | ChannelType.GuildAnnouncement = ChannelType.GuildText,
> extends Mixin(GuildThreadedChannel, TextChannel)<Type> {
  /**
   * Starts a standalone thread. Defaults to a private thread unless `type` specifies otherwise. Use
   * `message.startThread` to attach a thread to a message.
   *
   * @param reason Reason recorded in the audit log.
   */
  async startThread(options: GuildTextChannel.ThreadOptions, reason?: string) {
    const data = await this.client.api.channels //
      .createThread(this.id, Payload.write(options), undefined, { reason });
    return this.client.channels['~add'](data) as ThreadChannel;
  }
}
