import type { ChannelType } from 'discord-api-types/v10';
import { Mixin } from '#/utils/mixin.js';
import { GuildChildChannel } from './guild-child-channel.js';
import { TextChannel } from './text-channel.js';

/** Any channel that can be joined, whether or not the kind is known. These have messages too. */
export class GuildVoicedChannel<
  Type extends ChannelType.GuildVoice | ChannelType.GuildStageVoice | undefined =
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
