import type { ChannelType, RESTPostAPIStageInstanceJSONBody } from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { StageInstance } from '../stage-instance.js';
import { GuildVoicedChannel } from './guild-voiced-channel.js';

export class GuildStageChannel extends GuildVoicedChannel<ChannelType.GuildStageVoice> {
  get topic() {
    return this['~data'].topic ?? undefined;
  }
  // Only while it is live
  async fetchStage() {
    return new StageInstance(this.client, await this.client.api.stageInstances.get(this.id));
  }

  async startStage(options: StageInstance.Options, reason?: string) {
    const body = Payload.write<Omit<RESTPostAPIStageInstanceJSONBody, 'channel_id'>>(options);
    const data = await this.client.api.stageInstances //
      .create({ ...body, channel_id: this.id }, { reason });
    return new StageInstance(this.client, data);
  }
}
