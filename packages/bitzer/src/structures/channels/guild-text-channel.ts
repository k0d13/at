import type { ChannelType, RESTPostAPIChannelThreadsJSONBody } from 'discord-api-types/v10';
import { Mixin } from '#/utils/mixin.js';
import { Payload } from '#/utils/payload.js';
import { GuildThreadedChannel } from './guild-threaded-channel.js';
import { TextChannel } from './text-channel.js';
import type { ThreadChannel } from './thread-channel.js';

export namespace GuildTextChannel {
  /** How to set up a thread that is not started from a message. */
  export type ThreadOptions = Payload.Write<RESTPostAPIChannelThreadsJSONBody>;
}

/** A text channel in a guild. */
export class GuildTextChannel<
  Type extends ChannelType.GuildText | ChannelType.GuildAnnouncement = ChannelType.GuildText,
> extends Mixin(GuildThreadedChannel, TextChannel)<Type> {
  /**
   * Start a thread that is not from a message, which is private unless `type` says otherwise.
   *
   * To start one from a message, use the message's `startThread`.
   *
   * @param reason Shown in the audit log
   */
  async startThread(options: GuildTextChannel.ThreadOptions, reason?: string) {
    const data = await this.client.api.channels //
      .createThread(this.id, Payload.write(options), undefined, { reason });
    return this.client.channels['~add'](data) as ThreadChannel;
  }
}
