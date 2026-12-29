import type { ChannelType, RESTPostAPIStageInstanceJSONBody } from 'discord-api-types/v10';
import { Mixin } from '#/utils/mixin.js';
import { Payload } from '#/utils/payload.js';
import { StageInstance } from '../stage-instance.js';
import { GuildChildChannel } from './guild-child-channel.js';
import { TextChannel } from './text-channel.js';

export class GuildStageChannel extends Mixin(
  GuildChildChannel,
  TextChannel,
)<ChannelType.GuildStageVoice> {
  get topic() {
    return this['~data'].topic ?? undefined;
  }
  get bitrate() {
    return this['~data'].bitrate;
  }
  // 0 is no limit
  get userLimit() {
    return this['~data'].user_limit;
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
