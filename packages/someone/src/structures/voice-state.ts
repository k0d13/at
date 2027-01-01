import type { APIVoiceState, Snowflake } from 'discord-api-types/v10';
import { Base } from './base.js';
import type { Channel } from './channels/channel.js';
import { PartialGuildMember } from './guild-member.js';
import { PartialUser } from './user.js';

export namespace VoiceState {
  /** Discord voice state payload with a guild ID. */
  export type Data = APIVoiceState & { guild_id: Snowflake };
}

/** A user's voice connection in a guild. */
export class VoiceState extends Base<VoiceState.Data> {
  get id() {
    return this['~data'].user_id;
  }

  /** ID of the current voice channel, or `undefined` after the user disconnects. */
  get channelId() {
    return this['~data'].channel_id ?? undefined;
  }

  /** Current voice channel, or `undefined` after the user disconnects. */
  get channel() {
    const id = this.channelId;
    if (!id) return undefined;
    return this.client.channels['~getVoice']({ id, guild_id: this.guild.id });
  }

  get guild() {
    const id = this['~data'].guild_id;
    return this.client.guilds['~get']({ id });
  }

  get user() {
    const { id } = this;
    const cached = this.client.users.cache.get(id);
    return cached ?? new PartialUser(this.client, this['~data'].member?.user ?? { id });
  }

  get member() {
    const { guild, id } = this;
    const cached = guild.complete() ? guild.members.cache.get(id) : undefined;
    if (cached) return cached;

    const data = this['~data'].member ?? { user: { id } };
    return new PartialGuildMember(this.client, data, guild);
  }

  get sessionId() {
    return this['~data'].session_id;
  }

  /** Whether the user muted themselves or the server muted them. */
  get muted() {
    return this['~data'].self_mute || this['~data'].mute;
  }

  /** Whether the user deafened themselves or the server deafened them. */
  get deafened() {
    return this['~data'].self_deaf || this['~data'].deaf;
  }

  get selfMuted() {
    return this['~data'].self_mute;
  }

  get selfDeafened() {
    return this['~data'].self_deaf;
  }

  get serverMuted() {
    return this['~data'].mute;
  }
  get serverDeafened() {
    return this['~data'].deaf;
  }
  get streaming() {
    return this['~data'].self_stream ?? false;
  }
  get video() {
    return this['~data'].self_video;
  }

  /** Whether the user is in the audience of a stage channel. */
  get suppressed() {
    return this['~data'].suppress;
  }

  get requestedToSpeakAt() {
    const requested = this['~data'].request_to_speak_timestamp;
    return requested ? new Date(requested) : undefined;
  }

  /** Fetches the user's current voice state. */
  async fetch() {
    const data = await this.client.api.voice //
      .getUserVoiceState(this.guild.id, this.id);
    this['~patch'](data);
    return this;
  }

  /**
   * Moves the user to another voice channel.
   *
   * @param reason Reason recorded in the audit log.
   */
  async move(channel: Channel.Resolvable, reason?: string) {
    const id = Base['~resolveId'](channel);
    await this.member.edit({ channelId: id }, reason);
  }

  /** Moves the user to the stage audience when `true` and allows them to speak when `false`. */
  async setSuppressed(suppressed: boolean, reason?: string) {
    await this.client.api.voice.editUserVoiceState(
      this.guild.id,
      this.id,
      { channel_id: this.channelId, suppress: suppressed },
      { reason },
    );
  }

  /** Disconnects the user from voice. */
  async disconnect(reason?: string) {
    await this.member.edit({ channelId: null }, reason);
  }
}
