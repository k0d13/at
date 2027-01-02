import {
  type APIStageInstance,
  ChannelType,
  type RESTPatchAPIStageInstanceJSONBody,
  type RESTPostAPIStageInstanceJSONBody,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';
import type { GuildStageChannel } from './channels/guild-stage-channel.js';

export namespace StageInstance {
  /** Options for starting a stage in a stage channel. */
  export type Options = Payload.Body<Omit<RESTPostAPIStageInstanceJSONBody, 'channel_id'>>;

  /** Changes to a live stage. */
  export type EditOptions = Payload.Body<RESTPatchAPIStageInstanceJSONBody>;
}

/** A live session in a stage channel. */
export class StageInstance extends BaseSnowflake<APIStageInstance> {
  override toString() {
    return this.topic;
  }

  get topic() {
    return this[' data'].topic;
  }
  get privacyLevel() {
    return this[' data'].privacy_level;
  }
  get scheduledEventId() {
    return this[' data'].guild_scheduled_event_id ?? undefined;
  }

  get channel(): GuildStageChannel {
    const { channel_id: id, guild_id } = this[' data'];
    return this.client.channels[' get']({ id, guild_id, type: ChannelType.GuildStageVoice });
  }
  get guild() {
    return this.client.guilds[' get']({ id: this[' data'].guild_id });
  }

  /** Fetches the current stage instance. */
  async fetch() {
    const data = await this.client.api.stageInstances.get(this.channel.id);
    this[' patch'](data);
    return this;
  }

  /**
   * Updates the stage.
   *
   * @param reason Reason recorded in the audit log.
   * @returns A new stage instance object. The original is unchanged.
   */
  async edit(options: StageInstance.EditOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIStageInstanceJSONBody>(options);
    const data = await this.client.api.stageInstances.edit(this.channel.id, body, { reason });
    return this[' copy']()[' patch'](data);
  }

  /** Ends the live session and leaves the stage channel intact. */
  async delete(reason?: string) {
    await this.client.api.stageInstances.delete(this.channel.id, { reason });
  }
}
