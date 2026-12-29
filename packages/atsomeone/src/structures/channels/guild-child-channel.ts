import { Collection } from '@discordjs/collection';
import {
  ChannelType,
  type RESTPostAPIChannelInviteJSONBody,
  type RESTPostAPIChannelWebhookJSONBody,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { Invite } from '../invite.js';
import { Webhook } from '../webhook.js';
import type { GuildCategoryChannel } from './guild-category-channel.js';
import { GuildChannel } from './guild-channel.js';

/** Any channel that can be in a category. */
export abstract class GuildChildChannel<
  Type extends ChannelType | undefined = ChannelType,
> extends GuildChannel<Type> {
  get nsfw() {
    return this['~data'].nsfw;
  }

  /** How many seconds a user has to wait between messages. */
  get slowmode() {
    return this['~data'].rate_limit_per_user;
  }

  get parentId() {
    return this['~data'].parent_id ?? undefined;
  }
  get parent(): GuildCategoryChannel | undefined {
    const { parentId: id, guildId: guild_id } = this;
    if (!id) return undefined;
    return this.client.channels['~get']({ id, guild_id, type: ChannelType.GuildCategory });
  }

  /** Fetch the invites to this channel, by code. */
  async fetchInvites() {
    const invites = await this.client.api.channels.getInvites(this.id);
    return new Collection(invites.map((data) => [data.code, new Invite(this.client, data)]));
  }

  /** Fetch the webhooks of this channel, by id. */
  async fetchWebhooks() {
    const webhooks = await this.client.api.channels.getWebhooks(this.id);
    return new Collection(webhooks.map((data) => [data.id, new Webhook(this.client, data)]));
  }

  /**
   * Create an invite to this channel.
   *
   * @param reason Shown in the audit log
   */
  async createInvite(options: Invite.Options = {}, reason?: string) {
    const body = Payload.write<RESTPostAPIChannelInviteJSONBody>(options);
    const data = await this.client.api.channels.createInvite(this.id, body, { reason });
    return new Invite(this.client, data);
  }

  /** Create a webhook for this channel. */
  async createWebhook(options: Webhook.Options, reason?: string) {
    const body = Payload.write<RESTPostAPIChannelWebhookJSONBody>(options);
    const data = await this.client.api.channels.createWebhook(this.id, body, { reason });
    return new Webhook(this.client, data);
  }
}
