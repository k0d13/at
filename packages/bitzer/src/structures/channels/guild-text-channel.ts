import type { ChannelType, RESTPostAPIChannelThreadsJSONBody } from 'discord-api-types/v10';
import { Mixin } from '#/utils/mixin.js';
import { Payload } from '#/utils/payload.js';
import { GuildThreadedChannel } from './guild-threaded-channel.js';
import { TextChannel } from './text-channel.js';
import type { ThreadChannel } from './thread-channel.js';

export namespace GuildTextChannel {
  export type ThreadOptions = Payload.Write<RESTPostAPIChannelThreadsJSONBody>;
}

export class GuildTextChannel<
  Type extends ChannelType.GuildText | ChannelType.GuildAnnouncement = ChannelType.GuildText,
> extends Mixin(GuildThreadedChannel, TextChannel)<Type> {
  // Threads of a message come from the message instead
  async startThread(options: GuildTextChannel.ThreadOptions, reason?: string) {
    const data = await this.client.api.channels //
      .createThread(this.id, Payload.write(options), undefined, { reason });
    return this.client.channels['~add'](data) as ThreadChannel;
  }
}
