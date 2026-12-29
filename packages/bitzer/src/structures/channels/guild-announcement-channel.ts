import type { ChannelType } from 'discord-api-types/v10';
import { Base } from '../base.js';
import { PartialWebhook } from '../webhook.js';
import type { Channel } from './channel.js';
import { GuildTextChannel } from './guild-text-channel.js';

/** An announcement channel, whose messages other channels can follow. */
export class GuildAnnouncementChannel extends GuildTextChannel<ChannelType.GuildAnnouncement> {
  /**
   * Send what this publishes to another channel too, through a webhook.
   *
   * @param reason Shown in the audit log
   * @returns The webhook made in the other channel
   */
  async follow(into: Channel.Resolvable, reason?: string) {
    const target = Base['~resolveId'](into);
    const { webhook_id: id } = await this.client.api.channels //
      .followAnnouncements(this.id, target, { reason });
    return new PartialWebhook(this.client, { id });
  }
}
