import {
  type APIStageInstance,
  ChannelType,
  type RESTPatchAPIStageInstanceJSONBody,
  type RESTPostAPIStageInstanceJSONBody,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { Base } from './base.js';
import type { GuildStageChannel } from './channels/guild-stage-channel.js';

export namespace StageInstance {
  export type Options = Payload.Body<Omit<RESTPostAPIStageInstanceJSONBody, 'channel_id'>>;
  export type EditOptions = Payload.Body<RESTPatchAPIStageInstanceJSONBody>;
}

// A stage channel while it is live
export class StageInstance extends Base<APIStageInstance> {
  get id() {
    return this['~data'].id;
  }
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

  complete() {
    return true;
  }

  async fetch() {
    const data = await this.client.api.stageInstances.get(this.channel.id);
    this['~patch'](data);
    return this;
  }

  async edit(options: StageInstance.EditOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIStageInstanceJSONBody>(options);
    const data = await this.client.api.stageInstances.edit(this.channel.id, body, { reason });
    this['~patch'](data);
    return this;
  }

  // Ends it, which leaves the channel as it is
  async delete(reason?: string) {
    await this.client.api.stageInstances.delete(this.channel.id, { reason });
  }
}
