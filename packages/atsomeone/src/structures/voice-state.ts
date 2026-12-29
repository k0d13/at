import type { APIVoiceState, Snowflake } from 'discord-api-types/v10';
import { Base } from './base.js';
import type { Channel } from './channels/channel.js';
import { PartialGuildMember } from './guild-member.js';
import { PartialUser } from './user.js';

export namespace VoiceState {
  /** What Discord sends of a voice state, with its guild's id. */
  export type Data = APIVoiceState & { guild_id: Snowflake };
}

/** A user's connection to voice in a guild. */
export class VoiceState extends Base<VoiceState.Data> {
  get id() {
    return this['~data'].user_id;
  }

  /** Undefined once they have left. */
  get channel() {
    const id = this['~data'].channel_id;
    if (!id) return undefined;
    return this.client.channels['~getText']<Channel.Voice>({ id, guild_id: this.guild.id });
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

  /** Muted by themselves or by the server. */
  get muted() {
    return this['~data'].self_mute || this['~data'].mute;
  }

  /** Deafened by themselves or by the server. */
  get deafened() {
    return this['~data'].self_deaf || this['~data'].deaf;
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

  /** In the audience of a stage. */
  get suppressed() {
    return this['~data'].suppress;
  }

  get requestedToSpeakAt() {
    const requested = this['~data'].request_to_speak_timestamp;
    return requested ? new Date(requested) : undefined;
  }

  /** Fetch the voice state as it is now. */
  async fetch() {
    const data = await this.client.api.voice //
      .getUserVoiceState(this.guild.id, this.id);
    this['~patch'](data);
    return this;
  }

  /**
   * Move them to another voice channel.
   *
   * @param reason Shown in the audit log
   */
  async move(channel: Channel.Resolvable, reason?: string) {
    const id = Base['~resolveId'](channel);
    await this.member.edit({ channelId: id }, reason);
  }

  /** In a stage channel, move them to the audience, or let them speak. */
  async setSuppressed(suppressed: boolean, reason?: string) {
    await this.client.api.voice.editUserVoiceState(
      this.guild.id,
      this.id,
      { channel_id: this['~data'].channel_id ?? undefined, suppress: suppressed },
      { reason },
    );
  }

  /** Disconnect them from voice. */
  async disconnect(reason?: string) {
    await this.member.edit({ channelId: null }, reason);
  }
}
