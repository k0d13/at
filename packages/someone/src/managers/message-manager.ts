import { Collection, type ReadonlyCollection } from '@discordjs/collection';
import { makeURLSearchParams } from '@discordjs/rest';
import {
  type RESTGetAPIChannelMessagesPinsResult,
  type RESTGetAPIChannelMessagesQuery,
  Routes,
  type Snowflake,
} from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import type { TextChannel } from '#/structures/channels/text-channel.js';
import { type Emoji, PartialEmoji } from '#/structures/emoji.js';
import { Message, PartialMessage } from '#/structures/message.js';
import { BaseManager } from './base-manager.js';

export namespace MessageManager {
  /** Filters and pagination for message history. */
  export type FetchOptions = RESTGetAPIChannelMessagesQuery;

  /** Pagination for pinned messages. */
  export interface PinsOptions {
    /** Only messages pinned before this date. */
    before?: Date;
    /** Page size from 1 to 50. Defaults to 50. */
    limit?: number;
  }
}

/** Manages the channel's messages. */
export class MessageManager extends BaseManager {
  readonly #channel: TextChannel;

  constructor(channel: TextChannel) {
    super(channel.client);
    this.#channel = channel;
  }

  /**
   * Cached messages in this channel. Empty unless a cache limit is configured. All channels share
   * the limit.
   */
  get cache(): ReadonlyCollection<Snowflake, Message> {
    return this.client[' messages'].in(this.#channel.id);
  }

  // Prefer the cached message and fall back to a partial message
  ' get'(id: Snowflake): Message | PartialMessage {
    const { id: channel_id, guildId: guild_id } = this.#channel;
    return this.cache.get(id) ?? new PartialMessage(this.client, { id, channel_id, guild_id });
  }

  /** Returns a cached message or fetches it from Discord. */
  fetch(resolvable: Message.Resolvable, options?: BaseManager.FetchOptions): Promise<Message>;
  /** Fetches messages keyed by ID. Returns 50 by default and up to 100 per request. */
  fetch(options?: MessageManager.FetchOptions): Promise<Collection<Snowflake, Message>>;
  async fetch(
    target: Message.Resolvable | MessageManager.FetchOptions = {},
    { force }: BaseManager.FetchOptions = {},
  ) {
    const { id: channelId, guildId: guild_id } = this.#channel;
    const { api, ' messages': cache } = this.client;

    if (typeof target === 'string' || target instanceof PartialMessage) {
      const id = Base[' resolveId'](target);
      const cached = force ? undefined : this.cache.get(id);
      if (cached) return cached;

      const data = await api.channels.getMessage(channelId, id);
      return cache.add({ ...data, guild_id });
    }

    const messages = await api.channels.getMessages(channelId, target);
    return new Collection(messages.map((data) => [data.id, cache.add({ ...data, guild_id })]));
  }

  /** Fetches up to 50 pinned messages with their pin timestamps, most recently pinned first. */
  async fetchPins({ before, limit }: MessageManager.PinsOptions = {}) {
    const { id, guildId: guild_id } = this.#channel;
    const query = makeURLSearchParams({ before: before?.toISOString(), limit });
    const { items, has_more } = (await this.client.rest.get(Routes.channelMessagesPins(id), {
      query,
    })) as RESTGetAPIChannelMessagesPinsResult;

    return {
      items: items.map(({ message, pinned_at }) => ({
        message: this.client[' messages'].add({ ...message, guild_id }),
        pinnedAt: new Date(pinned_at),
      })),
      hasMore: has_more,
    };
  }

  /**
   * Updates a message.
   *
   * @returns A new message object. Existing objects are unchanged.
   */
  async edit(message: Message.Resolvable, options: Message.EditOptions) {
    const { id, guildId: guild_id } = this.#channel;
    const data = await this.client.api.channels //
      .editMessage(id, Base[' resolveId'](message), Message[' body'](options));
    return this.client[' messages'].make({ ...data, guild_id });
  }

  /** Deletes a message. */
  async delete(message: Message.Resolvable) {
    await this.client.api.channels //
      .deleteMessage(this.#channel.id, Base[' resolveId'](message));
  }

  /**
   * Deletes 2 to 100 messages in one request. All messages must be less than two weeks old.
   *
   * @param reason Reason recorded in the audit log.
   */
  async bulkDelete(messages: readonly Message.Resolvable[], reason?: string) {
    const ids = messages.map((message) => Base[' resolveId'](message));
    await this.client.api.channels.bulkDeleteMessages(this.#channel.id, ids, { reason });
  }

  /**
   * Pins a message.
   *
   * @param reason Reason recorded in the audit log.
   */
  async pin(message: Message.Resolvable, reason?: string) {
    await this.client.api.channels //
      .pinMessage(this.#channel.id, Base[' resolveId'](message), { reason });
  }

  /** Unpins a message. */
  async unpin(message: Message.Resolvable, reason?: string) {
    await this.client.api.channels //
      .unpinMessage(this.#channel.id, Base[' resolveId'](message), { reason });
  }

  /** Publishes an announcement to all channels following this one. */
  async publish(message: Message.Resolvable) {
    await this.client.api.channels //
      .crosspostMessage(this.#channel.id, Base[' resolveId'](message));
  }

  /** Adds a reaction to a message as the bot. */
  async react(message: Message.Resolvable, emoji: Emoji.Resolvable) {
    const identifier = PartialEmoji[' resolveIdentifier'](emoji);
    await this.client.api.channels //
      .addMessageReaction(this.#channel.id, Base[' resolveId'](message), identifier);
  }
}
