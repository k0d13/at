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

// Any that can be in a category
export abstract class GuildChildChannel<
  Type extends ChannelType = ChannelType,
> extends GuildChannel<Type> {
  get nsfw() {
    return this['~data'].nsfw;
  }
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

  async fetchInvites() {
    const invites = await this.client.api.channels.getInvites(this.id);
    return new Collection(invites.map((data) => [data.code, new Invite(this.client, data)]));
  }

  async fetchWebhooks() {
    const webhooks = await this.client.api.channels.getWebhooks(this.id);
    return new Collection(webhooks.map((data) => [data.id, new Webhook(this.client, data)]));
  }

  async createInvite(options: Invite.Options = {}, reason?: string) {
    const body = Payload.write<RESTPostAPIChannelInviteJSONBody>(options);
    const data = await this.client.api.channels.createInvite(this.id, body, { reason });
    return new Invite(this.client, data);
  }

  async createWebhook(options: Webhook.Options, reason?: string) {
    const body = Payload.write<RESTPostAPIChannelWebhookJSONBody>(options);
    const data = await this.client.api.channels.createWebhook(this.id, body, { reason });
    return new Webhook(this.client, data);
  }
}
