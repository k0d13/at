import {
  type ChannelType,
  type RESTPutAPIChannelVoiceStatusJSONBody,
  Routes,
} from 'discord-api-types/v10';
import type { SoundboardSound } from '../soundboard-sound.js';
import { GuildVoicedChannel } from './guild-voiced-channel.js';

/** A voice channel in a guild. */
export class GuildVoiceChannel extends GuildVoicedChannel<ChannelType.GuildVoice> {
  /** Only from the gateway. */
  get status() {
    return this['~data'].status ?? undefined;
  }

  /** Only from the gateway. */
  get voiceStartedAt() {
    const started = this['~data'].voice_start_time;
    return started ? new Date(started * 1000) : undefined;
  }

  /**
   * Set the status shown under the channel's name, up to 500 characters, or clear it with null.
   *
   * @param reason Shown in the audit log
   * @returns A new object, as this one stays as it was
   */
  async setStatus(status: string | null, reason?: string) {
    const body: RESTPutAPIChannelVoiceStatusJSONBody = { status };
    await this.client.rest.put(Routes.channelVoiceStatus(this.id), { body, reason });
    return this['~copy']()['~patch']({ status });
  }

  /**
   * Play a soundboard sound here.
   *
   * The client has to be in the channel. A sound from another guild has to be given as the object,
   * which says which guild that is.
   */
  async playSound(sound: SoundboardSound.Resolvable) {
    const isId = typeof sound === 'string';
    await this.client.api.channels.sendSoundboardSound(this.id, {
      sound_id: isId ? sound : sound.id,
      source_guild_id: isId ? undefined : sound.guild?.id,
    });
  }
}
