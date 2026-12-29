import type { ChannelType } from 'discord-api-types/v10';
import type { SoundboardSound } from '../soundboard-sound.js';
import { GuildVoicedChannel } from './guild-voiced-channel.js';

export class GuildVoiceChannel extends GuildVoicedChannel<ChannelType.GuildVoice> {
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
