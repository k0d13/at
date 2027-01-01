import { Collection } from '@discordjs/collection';
import type { ChannelType, Snowflake } from 'discord-api-types/v10';
import { Mixin } from '#/utils/mixin.js';
import type { VoiceState } from '../voice-state.js';
import { GuildChildChannel } from './guild-child-channel.js';
import { TextChannel } from './text-channel.js';

/** A voice-capable channel with text chat, including channels whose specific type is unknown. */
export class GuildVoicedChannel<
  Type extends ChannelType.GuildVoice | ChannelType.GuildStageVoice | undefined =
    | ChannelType.GuildVoice
    | ChannelType.GuildStageVoice,
> extends Mixin(GuildChildChannel, TextChannel)<Type> {
  /**
   * Cached voice states of everyone in the channel, including the bot, keyed by user ID. Empty
   * unless `guilds` and `voiceStates` are cached.
   */
  get voiceStates(): Collection<Snowflake, VoiceState> {
    const states = this.guild?.voiceStates.cache;
    return states?.filter((state) => state.channelId === this.id) ?? new Collection();
  }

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
