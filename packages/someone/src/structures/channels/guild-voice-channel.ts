import {
  type ChannelType,
  type RESTPutAPIChannelVoiceStatusJSONBody,
  Routes,
} from 'discord-api-types/v10';
import type { SoundboardSound } from '../soundboard-sound.js';
import { GuildVoicedChannel } from './guild-voiced-channel.js';

/** A voice channel in a guild. */
export class GuildVoiceChannel extends GuildVoicedChannel<ChannelType.GuildVoice> {
  /** Channel status supplied by the gateway. */
  get status() {
    return this['~data'].status ?? undefined;
  }

  /** Voice session start time supplied by the gateway. */
  get voiceStartedAt() {
    const started = this['~data'].voice_start_time;
    return started ? new Date(started * 1000) : undefined;
  }

  /**
   * Sets the channel status, up to 500 characters. Pass `null` to clear it.
   *
   * @param reason Reason recorded in the audit log.
   * @returns A new channel object. The original is unchanged.
   */
  async setStatus(status: string | null, reason?: string) {
    const body: RESTPutAPIChannelVoiceStatusJSONBody = { status };
    await this.client.rest.put(Routes.channelVoiceStatus(this.id), { body, reason });
    return this['~copy']()['~patch']({ status });
  }

  /**
   * Plays a soundboard sound in the connected voice channel. For a sound from another guild, pass
   * the full sound object so Discord receives its source guild ID.
   */
  async playSound(sound: SoundboardSound.Resolvable) {
    const isId = typeof sound === 'string';
    await this.client.api.channels.sendSoundboardSound(this.id, {
      sound_id: isId ? sound : sound.id,
      source_guild_id: isId ? undefined : sound.guild?.id,
    });
  }
}
