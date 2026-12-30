import type { ChannelType, RESTPostAPIStageInstanceJSONBody } from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { StageInstance } from '../stage-instance.js';
import { GuildVoicedChannel } from './guild-voiced-channel.js';

/** A stage channel. */
export class GuildStageChannel extends GuildVoicedChannel<ChannelType.GuildStageVoice> {
  get topic() {
    return this['~data'].topic ?? undefined;
  }

  /** Fetches the stage instance for a live stage channel. */
  async fetchStage() {
    return new StageInstance(this.client, await this.client.api.stageInstances.get(this.id));
  }

  /**
   * Starts a live stage in this channel.
   *
   * @param reason Reason recorded in the audit log.
   */
  async startStage(options: StageInstance.Options, reason?: string) {
    const body = Payload.write<Omit<RESTPostAPIStageInstanceJSONBody, 'channel_id'>>(options);
    const data = await this.client.api.stageInstances //
      .create({ ...body, channel_id: this.id }, { reason });
    return new StageInstance(this.client, data);
  }
}
