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
  /** Which messages to get. */
  export type MessagesOptions = RESTGetAPIChannelMessagesQuery;

  /** Which pins to get. */
  export interface PinsOptions {
    /** Only messages pinned before this */
    before?: Date;
    /** From 1 to 50, 50 by default */
    limit?: number;
  }
}

/** Anywhere with messages, whether or not the kind is known. */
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

  /** Get one message of this channel from the cache, or fetch it. */
  async fetchMessage(id: Snowflake, { force }: BaseManager.FetchOptions = {}): Promise<Message> {
    const cached = force ? undefined : this.client.messages.cache.get(id);
    if (cached?.channelId === this.id) return cached;

    const data = await this.client.api.channels.getMessage(this.id, id);
    return this.client.messages['~add']({ ...data, guild_id: this.guildId });
  }

  /**
   * Fetch messages from here, by id.
   *
   * Discord gives 50 unless `limit` says otherwise, and at most 100 at a time.
   */
  async fetchMessages(options: TextChannel.MessagesOptions = {}) {
    const messages = await this.client.api.channels.getMessages(this.id, options);

    return new Collection(
      messages.map((data) => {
        return [data.id, this.client.messages['~add']({ ...data, guild_id: this.guildId })];
      }),
    );
  }

  /**
   * Fetch the pinned messages and when each was pinned, from the last pinned.
   *
   * Discord gives at most 50 at a time.
   */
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

  /** Send a message here. */
  async send(options: Message.Options) {
    const data = await this.client.api.channels //
      .createMessage(this.id, Message['~body'](options));
    return this.client.messages['~add']({ ...data, guild_id: this.guildId });
  }

  /** Show the client as typing here. */
  async sendTyping() {
    await this.client.api.channels.showTyping(this.id);
  }

  /**
   * Delete 2 to 100 messages at once.
   *
   * @param reason Shown in the audit log
   */
  async deleteMessages(messages: readonly Message.Resolvable[], reason?: string) {
    const ids = messages.map((message) => Base['~resolveId'](message));
    await this.client.api.channels.bulkDeleteMessages(this.id, ids, { reason });
  }
}
