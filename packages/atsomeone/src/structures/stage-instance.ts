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
  /** A new stage, in the channel it is started on. */
  export type Options = Payload.Body<Omit<RESTPostAPIStageInstanceJSONBody, 'channel_id'>>;

  /** What to change on a stage. */
  export type EditOptions = Payload.Body<RESTPatchAPIStageInstanceJSONBody>;
}

/** A stage channel while it is live. */
export class StageInstance extends BaseSnowflake<APIStageInstance> {
  override toString() {
    return this.topic;
  }

  get topic() {
    return this['~data'].topic;
  }
  get privacyLevel() {
    return this['~data'].privacy_level;
  }
  get scheduledEventId() {
    return this['~data'].guild_scheduled_event_id ?? undefined;
  }

  get channel(): GuildStageChannel {
    const { channel_id: id, guild_id } = this['~data'];
    return this.client.channels['~get']({ id, guild_id, type: ChannelType.GuildStageVoice });
  }
  get guild() {
    return this.client.guilds['~get']({ id: this['~data'].guild_id });
  }

  /** Fetch the stage again. */
  async fetch() {
    const data = await this.client.api.stageInstances.get(this.channel.id);
    this['~patch'](data);
    return this;
  }

  /**
   * Change the stage.
   *
   * @param reason Shown in the audit log
   * @returns A new object, as this one stays as it was
   */
  async edit(options: StageInstance.EditOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIStageInstanceJSONBody>(options);
    const data = await this.client.api.stageInstances.edit(this.channel.id, body, { reason });
    return this['~copy']()['~patch'](data);
  }

  /** End the stage, which leaves the channel as it is. */
  async delete(reason?: string) {
    await this.client.api.stageInstances.delete(this.channel.id, { reason });
  }
}
