import type {
  CreateWebhookMessageOptions,
  EditWebhookMessageOptions,
} from '@discordjs/core/http-only';
import type { ImageURLOptions } from '@discordjs/rest';
import type {
  APIWebhook,
  RESTPatchAPIWebhookJSONBody,
  RESTPostAPIChannelWebhookJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';
import { Message } from './message.js';

export namespace PartialWebhook {
  /** What Discord sends of a partial webhook. */
  export type Data = Pick<APIWebhook, 'id'> & Partial<APIWebhook>;
}

/**
 * A webhook with only some of its data.
 *
 * Its id and token are enough to send with, even in a guild the client is not in.
 */
export class PartialWebhook<
  Data extends PartialWebhook.Data = PartialWebhook.Data,
> extends BaseSnowflake<Data> {
  /** Only on webhooks this client can send with. */
  get token(): Data['token'] {
    return this['~data'].token;
  }

  /** Undefined without a token. */
  get url() {
    return this.token && `https://discord.com/api/webhooks/${this.id}/${this.token}`;
  }
  get name(): Data['name'] {
    return this['~data'].name;
  }
  get avatar(): Data['avatar'] {
    return this['~data'].avatar;
  }

  /** Get the URL of its default avatar, if it has one. */
  avatarUrl(options?: ImageURLOptions) {
    const hash = this['~data'].avatar;
    return hash ? this.client.rest.cdn.avatar(this.id, hash, options) : undefined;
  }

  get applicationId(): Data['application_id'] {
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

  override complete(): this is Webhook {
    return this instanceof Webhook;
  }

  /** Fetch the whole webhook. */
  async fetch(): Promise<Webhook> {
    return this.client.fetchWebhook(this.id, this.token);
  }

  /**
   * Change the webhook.
   *
   * The token cannot move it to another channel, so that takes the client's permissions.
   *
   * @param reason Shown in the audit log
   * @returns A new object, as this one stays as it was
   */
  async edit(options: Webhook.EditOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIWebhookJSONBody>(options);
    // The token cannot move it to another channel, which takes the client's permissions
    const token = body.channel_id ? undefined : this.token;
    const data = await this.client.api.webhooks.edit(this.id, body, { token, reason });
    return this['~copy']()['~patch'](data as Partial<Data>);
  }

  /** Delete the webhook. */
  async delete(reason?: string) {
    await this.client.api.webhooks.delete(this.id, { token: this.token, reason });
  }

  /**
   * Send a message through the webhook.
   *
   * Its messages can only be changed through it.
   *
   * @throws If it has no token
   */
  async send(options: Webhook.MessageOptions) {
    const data = await this.client.api.webhooks.execute(this.id, this['~requireToken'](), {
      ...Message['~body']<CreateWebhookMessageOptions>(options),
      wait: true,
    });

    return new Message(this.client, { ...data, guild_id: this['~data'].guild_id ?? undefined });
  }

  /**
   * Fetch a message it sent. One in a thread is only found by giving the thread.
   *
   * @throws If it has no token
   */
  async fetchMessage(id: Snowflake, threadId?: Snowflake) {
    const data = await this.client.api.webhooks //
      .getMessage(this.id, this['~requireToken'](), id, { thread_id: threadId });
    return new Message(this.client, { ...data, guild_id: this['~data'].guild_id ?? undefined });
  }

  /**
   * Change a message it sent.
   *
   * @throws If it has no token
   */
  async editMessage(id: Snowflake, options: Webhook.EditMessageOptions) {
    const data = await this.client.api.webhooks //
      .editMessage(this.id, this['~requireToken'](), id, Message['~body'](options));
    return new Message(this.client, { ...data, guild_id: this['~data'].guild_id ?? undefined });
  }

  /**
   * Delete a message it sent. One in a thread is only found by giving the thread.
   *
   * @throws If it has no token
   */
  async deleteMessage(id: Snowflake, threadId?: Snowflake) {
    await this.client.api.webhooks //
      .deleteMessage(this.id, this['~requireToken'](), id, { thread_id: threadId });
  }

  '~requireToken'() {
    if (!this.token) throw new Error('This webhook has no token to send with');
    return this.token;
  }
}

export namespace Webhook {
  /** What a new webhook is made from. */
  export type Options = Payload.Body<RESTPostAPIChannelWebhookJSONBody>;

  /** What can be changed about a webhook. */
  export type EditOptions = Payload.Body<RESTPatchAPIWebhookJSONBody>;

  /** A message to send through a webhook. */
  export type MessageOptions = Message.With<Omit<CreateWebhookMessageOptions, 'wait'>>;

  /** What to change about a message a webhook sent. */
  export type EditMessageOptions = Message.With<EditWebhookMessageOptions>;
}

/** A webhook, which posts messages to a channel. */
export class Webhook extends PartialWebhook<APIWebhook> {
  get type() {
    return this['~data'].type;
  }

  /** Undefined when the webhook was fetched with its token. */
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
