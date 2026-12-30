import type { ChannelType } from 'discord-api-types/v10';
import { Mixin } from '#/utils/mixin.js';
import { GuildChildChannel } from './guild-child-channel.js';
import { TextChannel } from './text-channel.js';

/** A voice-capable channel with text chat, including channels whose specific type is unknown. */
export class GuildVoicedChannel<
  Type extends ChannelType.GuildVoice | ChannelType.GuildStageVoice | undefined =
    | ChannelType.GuildVoice
    | ChannelType.GuildStageVoice,
> extends Mixin(GuildChildChannel, TextChannel)<Type> {
  /** Audio bitrate in bits per second. */
  get bitrate() {
    return this['~data'].bitrate;
  }

  /** Maximum number of users. Zero means unlimited. */
  get userLimit() {
    return this['~data'].user_limit;
  }

  /** Voice region ID, or `undefined` when Discord chooses the region automatically. */
  get rtcRegion() {
    return this['~data'].rtc_region ?? undefined;
  }

  /** Camera video quality, or `undefined` when Discord chooses it automatically. */
  get videoQualityMode() {
    return this['~data'].video_quality_mode;
  }
}
