import type { ChannelType } from 'discord-api-types/v10';
import { Base } from '../base.js';
import { PartialWebhook } from '../webhook.js';
import type { Channel } from './channel.js';
import { GuildTextChannel } from './guild-text-channel.js';

/** Announcement channel whose published messages can be followed by other channels. */
export class GuildAnnouncementChannel extends GuildTextChannel<ChannelType.GuildAnnouncement> {
  /**
   * Creates a webhook that forwards published announcements to the destination channel.
   *
   * @param reason Reason recorded in the audit log.
   * @returns The webhook created in the destination channel.
   */
  async follow(into: Channel.Resolvable, reason?: string) {
    const target = Base['~resolveId'](into);
    const { webhook_id: id } = await this.client.api.channels //
      .followAnnouncements(this.id, target, { reason });
    return new PartialWebhook(this.client, { id });
  }
}
