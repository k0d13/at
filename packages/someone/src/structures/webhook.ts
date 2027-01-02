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
import { MissingWebhookTokenError } from '#/errors/missing-webhook-token-error.js';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';
import { Message } from './message.js';

export namespace PartialWebhook {
  /** Discord payload for a partial webhook. */
  export type Data = Pick<APIWebhook, 'id'> & Partial<APIWebhook>;
}

/**
 * A webhook with partial data. The ID and token are enough to send messages, even if the client has
 * not joined the guild.
 */
export class PartialWebhook<
  Data extends PartialWebhook.Data = PartialWebhook.Data,
> extends BaseSnowflake<Data> {
  /** Token used to send messages, if available to the client. */
  get token(): Data['token'] {
    return this[' data'].token;
  }

  /** Webhook URL, or `undefined` if the token is unavailable. */
  get url() {
    return this.token && `https://discord.com/api/webhooks/${this.id}/${this.token}`;
  }
  get name(): Data['name'] {
    return this[' data'].name;
  }
  get avatar(): Data['avatar'] {
    return this[' data'].avatar;
  }

  /** Returns the webhook's default avatar URL, if set. */
  avatarUrl(options?: ImageURLOptions) {
    const hash = this[' data'].avatar;
    return hash ? this.client.rest.cdn.avatar(this.id, hash, options) : undefined;
  }

  get applicationId(): Data['application_id'] {
    return this[' data'].application_id;
  }

  get channel() {
    const { channel_id: id, guild_id } = this[' data'];
    if (!id) return undefined;
    return this.client.channels[' get']({ id, guild_id: guild_id ?? undefined });
  }

  get guild() {
    const id = this[' data'].guild_id;
    if (!id) return undefined;
    return this.client.guilds[' get']({ id });
  }

  /** Guild whose announcements the webhook follows. */
  get sourceGuild() {
    const { source_guild } = this[' data'];
    return source_guild && this.client.guilds[' get'](source_guild);
  }

  /** Announcement channel that the webhook follows. */
  get sourceChannel() {
    const { source_channel, source_guild } = this[' data'];
    if (!source_channel) return undefined;
    return this.client.channels[' get']({ ...source_channel, guild_id: source_guild?.id });
  }

  override complete(): this is Webhook {
    return this instanceof Webhook;
  }

  /** Fetches the full webhook. */
  async fetch(): Promise<Webhook> {
    return this.client.fetchWebhook(this.id, this.token);
  }

  /**
   * Updates the webhook. Moving a webhook to another channel requires the client's permissions.
   *
   * @param reason Reason recorded in the audit log.
   * @returns A new webhook object. The original is unchanged.
   */
  async edit(options: Webhook.EditOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIWebhookJSONBody>(options);
    const token = body.channel_id ? undefined : this.token;
    const data = await this.client.api.webhooks.edit(this.id, body, { token, reason });
    return this[' copy']()[' patch'](data as Partial<Data>);
  }

  /** Deletes the webhook. */
  async delete(reason?: string) {
    await this.client.api.webhooks.delete(this.id, { token: this.token, reason });
  }

  /**
   * Sends a message through the webhook. Only the webhook can edit the message.
   *
   * @throws If the webhook has no token.
   */
  async send(options: Webhook.MessageOptions) {
    const data = await this.client.api.webhooks.execute(this.id, this[' requireToken'](), {
      ...Message[' body']<CreateWebhookMessageOptions>(options),
      wait: true,
    });

    return new Message(this.client, { ...data, guild_id: this[' data'].guild_id ?? undefined });
  }

  /** Sends a Slack-compatible payload with its original field names. */
  async executeSlack(body: unknown, { wait, threadId }: Webhook.ExecuteOptions = {}) {
    await this.client.api.webhooks.executeSlack(this.id, this[' requireToken'](), body, {
      wait,
      thread_id: threadId,
    });
  }

  /** Sends a GitHub-compatible payload with its original field names. */
  async executeGitHub(body: unknown, { wait, threadId }: Webhook.ExecuteOptions = {}) {
    await this.client.api.webhooks.executeGitHub(this.id, this[' requireToken'](), body, {
      wait,
      thread_id: threadId,
    });
  }

  /**
   * Fetches a message sent by this webhook. Messages in threads require the thread ID.
   *
   * @throws If the webhook has no token.
   */
  async fetchMessage(id: Snowflake, threadId?: Snowflake) {
    const data = await this.client.api.webhooks //
      .getMessage(this.id, this[' requireToken'](), id, { thread_id: threadId });
    return new Message(this.client, { ...data, guild_id: this[' data'].guild_id ?? undefined });
  }

  /**
   * Edits a message sent by this webhook.
   *
   * @throws If the webhook has no token.
   */
  async editMessage(id: Snowflake, options: Webhook.EditMessageOptions) {
    const data = await this.client.api.webhooks //
      .editMessage(this.id, this[' requireToken'](), id, Message[' body'](options));
    return new Message(this.client, { ...data, guild_id: this[' data'].guild_id ?? undefined });
  }

  /**
   * Deletes a message sent by this webhook. Messages in threads require the thread ID.
   *
   * @throws If the webhook has no token.
   */
  async deleteMessage(id: Snowflake, threadId?: Snowflake) {
    await this.client.api.webhooks //
      .deleteMessage(this.id, this[' requireToken'](), id, { thread_id: threadId });
  }

  ' requireToken'() {
    if (!this.token) throw new MissingWebhookTokenError({ webhookId: this.id });
    return this.token;
  }
}

export namespace Webhook {
  /** Options for creating a webhook. Supply the avatar as its contents or a data URI. */
  export type Options = Payload.Body<RESTPostAPIChannelWebhookJSONBody, 'avatar'>;

  /** Changes to an existing webhook. */
  export type EditOptions = Payload.Body<RESTPatchAPIWebhookJSONBody, 'avatar'>;

  /** Options for sending a webhook message. */
  export type MessageOptions = Message.With<Omit<CreateWebhookMessageOptions, 'wait'>>;

  /** Query options for Slack and GitHub compatible webhooks. */
  export interface ExecuteOptions {
    wait?: boolean;
    threadId?: Snowflake;
  }

  /** Changes to an existing webhook message. */
  export type EditMessageOptions = Message.With<EditWebhookMessageOptions>;
}

/** A webhook that posts messages to a channel. */
export class Webhook extends PartialWebhook<APIWebhook> {
  get type() {
    return this[' data'].type;
  }

  /** User who created the webhook, or `undefined` when fetched with the webhook token. */
  get creator() {
    const { user } = this[' data'];
    return user && this.client.users[' get'](user);
  }

  override async fetch() {
    const data = await this.client.api.webhooks.get(this.id, { token: this.token });
    this[' patch'](data);
    return this;
  }
}
