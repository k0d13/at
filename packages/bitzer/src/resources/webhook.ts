import type {
  CreateWebhookMessageOptions,
  EditWebhookMessageOptions,
} from '@discordjs/core/http-only';
import type { ImageURLOptions } from '@discordjs/rest';
import { DiscordSnowflake } from '@sapphire/snowflake';
import type {
  APIWebhook,
  RESTPatchAPIWebhookJSONBody,
  RESTPostAPIChannelWebhookJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { Message } from './message.js';
import { Resource } from './resource.js';

export namespace PartialWebhook {
  export type Data = Pick<APIWebhook, 'id'> & Partial<APIWebhook>;
}

// Its id and token are enough to send with, even in a guild the client is not in
export class PartialWebhook<
  D extends PartialWebhook.Data = PartialWebhook.Data,
> extends Resource<D> {
  get id() {
    return this['~data'].id;
  }

  // Only on webhooks this client can send with
  get token(): D['token'] {
    return this['~data'].token;
  }
  get url() {
    return this.token && `https://discord.com/api/webhooks/${this.id}/${this.token}`;
  }
  get name(): D['name'] {
    return this['~data'].name;
  }
  get avatar(): D['avatar'] {
    return this['~data'].avatar;
  }

  avatarUrl(options?: ImageURLOptions) {
    const hash = this['~data'].avatar;
    return hash ? this.client.rest.cdn.avatar(this.id, hash, options) : undefined;
  }

  get applicationId(): D['application_id'] {
    return this['~data'].application_id;
  }

  get channel() {
    const { channel_id: id, guild_id } = this['~data'];
    if (!id) return undefined;
    return this.client.channels['~get']({ id, guild_id: guild_id ?? undefined });
  }

  get guild() {
    const id = this['~data'].guild_id;
    if (!id) return undefined;
    return this.client.guilds['~get']({ id });
  }

  get createdTimestamp() {
    return DiscordSnowflake.timestampFrom(this.id);
  }
  get createdAt() {
    return new Date(this.createdTimestamp);
  }

  complete(): this is Webhook {
    return this instanceof Webhook;
  }

  async fetch(): Promise<Webhook> {
    return this.client.fetchWebhook(this.id, this.token);
  }

  async edit(options: Webhook.EditOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIWebhookJSONBody>(options);
    // The token cannot move it to another channel, which takes the client's permissions
    const token = body.channel_id ? undefined : this.token;
    const data = await this.client.api.webhooks.edit(this.id, body, { token, reason });
    this['~patch'](data as Partial<D>);
    return this;
  }

  async delete(reason?: string) {
    await this.client.api.webhooks.delete(this.id, { token: this.token, reason });
  }

  // Its messages can only be changed through it, and in a thread only by giving the thread
  async send(options: Webhook.MessageOptions) {
    const data = await this.client.api.webhooks.execute(this.id, this.#requireToken(), {
      ...Message['~body']<CreateWebhookMessageOptions>(options),
      wait: true,
    });

    return new Message(this.client, { ...data, guild_id: this['~data'].guild_id ?? undefined });
  }

  async fetchMessage(id: Snowflake, threadId?: Snowflake) {
    const data = await this.client.api.webhooks //
      .getMessage(this.id, this.#requireToken(), id, { thread_id: threadId });
    return new Message(this.client, { ...data, guild_id: this['~data'].guild_id ?? undefined });
  }

  async editMessage(id: Snowflake, options: Webhook.EditMessageOptions) {
    const data = await this.client.api.webhooks //
      .editMessage(this.id, this.#requireToken(), id, Message['~body'](options));
    return new Message(this.client, { ...data, guild_id: this['~data'].guild_id ?? undefined });
  }

  async deleteMessage(id: Snowflake, threadId?: Snowflake) {
    await this.client.api.webhooks //
      .deleteMessage(this.id, this.#requireToken(), id, { thread_id: threadId });
  }

  #requireToken() {
    if (!this.token) throw new Error('This webhook has no token to send with');
    return this.token;
  }
}

export namespace Webhook {
  export type Resolvable = Snowflake | PartialWebhook;
  export type Options = Payload.Body<RESTPostAPIChannelWebhookJSONBody>;
  export type EditOptions = Payload.Body<RESTPatchAPIWebhookJSONBody>;
  export type MessageOptions = Message.With<Omit<CreateWebhookMessageOptions, 'wait'>>;
  export type EditMessageOptions = Message.With<EditWebhookMessageOptions>;
}

export class Webhook extends PartialWebhook<APIWebhook> {
  get type() {
    return this['~data'].type;
  }

  get creator() {
    const { user } = this['~data'];
    return user && this.client.users['~add'](user);
  }

  override async fetch() {
    const data = await this.client.api.webhooks.get(this.id, { token: this.token });
    this['~patch'](data);
    return this;
  }
}
