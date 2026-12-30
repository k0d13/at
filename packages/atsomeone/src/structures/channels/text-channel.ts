import { Collection } from '@discordjs/collection';
import { makeURLSearchParams } from '@discordjs/rest';
import {
  type ChannelType,
  type RESTGetAPIChannelMessagesPinsResult,
  type RESTGetAPIChannelMessagesQuery,
  Routes,
  type Snowflake,
} from 'discord-api-types/v10';
import type { BaseManager } from '#/managers/base-manager.js';
import { Base } from '../base.js';
import { Message } from '../message.js';
import { BaseChannel } from './base-channel.js';

export namespace TextChannel {
  /** Filters and pagination for message history. */
  export type MessagesOptions = RESTGetAPIChannelMessagesQuery;

  /** Pagination for pinned messages. */
  export interface PinsOptions {
    /** Only messages pinned before this date. */
    before?: Date;
    /** Page size from 1 to 50. Defaults to 50. */
    limit?: number;
  }
}

/** A channel that supports messages, even when its specific type is unknown. */
export class TextChannel<
  Type extends ChannelType | undefined = ChannelType | undefined,
> extends BaseChannel<Type> {
  get lastMessageId() {
    return this['~data'].last_message_id ?? undefined;
  }

  get lastPinAt() {
    const pinned = this['~data'].last_pin_timestamp;
    return pinned ? new Date(pinned) : undefined;
  }

  /** Returns the cached message for this channel or fetches it from Discord. */
  async fetchMessage(id: Snowflake, { force }: BaseManager.FetchOptions = {}): Promise<Message> {
    const cached = force ? undefined : this.client.messages.cache.get(id);
    if (cached?.channelId === this.id) return cached;

    const data = await this.client.api.channels.getMessage(this.id, id);
    return this.client.messages['~add']({ ...data, guild_id: this.guildId });
  }

  /** Fetches messages keyed by ID. Returns 50 by default and up to 100 per request. */
  async fetchMessages(options: TextChannel.MessagesOptions = {}) {
    const messages = await this.client.api.channels.getMessages(this.id, options);

    return new Collection(
      messages.map((data) => {
        return [data.id, this.client.messages['~add']({ ...data, guild_id: this.guildId })];
      }),
    );
  }

  /** Fetches up to 50 pinned messages with their pin timestamps, most recently pinned first. */
  async fetchPins({ before, limit }: TextChannel.PinsOptions = {}) {
    const query = makeURLSearchParams({ before: before?.toISOString(), limit });
    const { items } = (await this.client.rest.get(Routes.channelMessagesPins(this.id), {
      query,
    })) as RESTGetAPIChannelMessagesPinsResult;

    return items.map(({ message, pinned_at }) => ({
      message: this.client.messages['~add']({ ...message, guild_id: this.guildId }),
      pinnedAt: new Date(pinned_at),
    }));
  }

  /** Sends a message to this channel. */
  async send(options: Message.Options) {
    const data = await this.client.api.channels //
      .createMessage(this.id, Message['~body'](options));
    return this.client.messages['~add']({ ...data, guild_id: this.guildId });
  }

  /** Displays the bot's typing indicator in this channel. */
  async sendTyping() {
    await this.client.api.channels.showTyping(this.id);
  }

  /**
   * Deletes 2 to 100 messages in one request. All messages must be less than two weeks old.
   *
   * @param reason Reason recorded in the audit log.
   */
  async deleteMessages(messages: readonly Message.Resolvable[], reason?: string) {
    const ids = messages.map((message) => Base['~resolveId'](message));
    await this.client.api.channels.bulkDeleteMessages(this.id, ids, { reason });
  }
}
