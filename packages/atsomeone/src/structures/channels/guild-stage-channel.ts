import type { ChannelType, RESTPostAPIStageInstanceJSONBody } from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { StageInstance } from '../stage-instance.js';
import { GuildVoicedChannel } from './guild-voiced-channel.js';

/** A stage channel. */
export class GuildStageChannel extends GuildVoicedChannel<ChannelType.GuildStageVoice> {
  get topic() {
    return this['~data'].topic ?? undefined;
  }

  /** Fetch the stage, which there only is while the channel is live. */
  async fetchStage() {
    return new StageInstance(this.client, await this.client.api.stageInstances.get(this.id));
  }

  /**
   * Go live, by starting a stage here.
   *
   * @param reason Shown in the audit log
   */
  async startStage(options: StageInstance.Options, reason?: string) {
    const body = Payload.write<Omit<RESTPostAPIStageInstanceJSONBody, 'channel_id'>>(options);
    const data = await this.client.api.stageInstances //
      .create({ ...body, channel_id: this.id }, { reason });
    return new StageInstance(this.client, data);
  }
}
