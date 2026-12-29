import type { ChannelType } from 'discord-api-types/v10';
import { Mixin } from '#/utils/mixin.js';
import type { SoundboardSound } from '../soundboard-sound.js';
import { GuildChildChannel } from './guild-child-channel.js';
import { TextChannel } from './text-channel.js';

export class GuildVoiceChannel extends Mixin(
  GuildChildChannel,
  TextChannel,
)<ChannelType.GuildVoice> {
  get bitrate() {
    return this['~data'].bitrate;
  }
  // 0 is no limit
  get userLimit() {
    return this['~data'].user_limit;
  }

  // Both only from the gateway
  get status() {
    return this['~data'].status ?? undefined;
  }

  get voiceStartedAt() {
    const started = this['~data'].voice_start_time;
    return started ? new Date(started * 1000) : undefined;
  }

  // The client has to be in here. One from another guild has to say which
  async playSound(sound: SoundboardSound.Resolvable) {
    const isId = typeof sound === 'string';
    await this.client.api.channels.sendSoundboardSound(this.id, {
      sound_id: isId ? sound : sound.id,
      source_guild_id: isId ? undefined : sound.guild?.id,
    });
  }
}
