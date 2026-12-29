import type { ChannelType } from 'discord-api-types/v10';
import { Mixin } from '#/utils/mixin.js';
import { GuildChildChannel } from './guild-child-channel.js';
import { TextChannel } from './text-channel.js';

/** Any channel that can be joined, which also has messages. */
export abstract class GuildVoicedChannel<
  Type extends ChannelType.GuildVoice | ChannelType.GuildStageVoice =
    | ChannelType.GuildVoice
    | ChannelType.GuildStageVoice,
> extends Mixin(GuildChildChannel, TextChannel)<Type> {
  /** In bits per second. */
  get bitrate() {
    return this['~data'].bitrate;
  }

  /** 0 is no limit. */
  get userLimit() {
    return this['~data'].user_limit;
  }
}
