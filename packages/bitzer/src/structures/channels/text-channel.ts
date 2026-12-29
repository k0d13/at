import { Collection } from '@discordjs/collection';
import { makeURLSearchParams } from '@discordjs/rest';
import {
  type ChannelType,
  type RESTGetAPIChannelMessagesPinsResult,
  type RESTGetAPIChannelMessagesQuery,
  Routes,
  type Snowflake,
} from 'discord-api-types/v10';
import { Base } from '../base.js';
import { Message } from '../message.js';
import { BaseChannel } from './base-channel.js';

export namespace TextChannel {
  export type MessagesOptions = RESTGetAPIChannelMessagesQuery;

  export interface PinsOptions {
    before?: Date;
    limit?: number;
  }
}

// Anywhere with messages, whether or not the kind is known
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

  async fetchMessage(id: Snowflake) {
    const data = await this.client.api.channels.getMessage(this.id, id);
    return new Message(this.client, { ...data, guild_id: this.guildId });
  }

  async fetchMessages(options: TextChannel.MessagesOptions = {}) {
    const messages = await this.client.api.channels.getMessages(this.id, options);

    return new Collection(
      messages.map((data) => {
        return [data.id, new Message(this.client, { ...data, guild_id: this.guildId })];
      }),
    );
  }

  // Up to 50 at a time, from the last pinned
  async fetchPins({ before, limit }: TextChannel.PinsOptions = {}) {
    const query = makeURLSearchParams({ before: before?.toISOString(), limit });
    const { items } = (await this.client.rest.get(Routes.channelMessagesPins(this.id), {
      query,
    })) as RESTGetAPIChannelMessagesPinsResult;

    return items.map(({ message, pinned_at }) => ({
      message: new Message(this.client, { ...message, guild_id: this.guildId }),
      pinnedAt: new Date(pinned_at),
    }));
  }

  async send(options: Message.Options) {
    const data = await this.client.api.channels //
      .createMessage(this.id, Message['~body'](options));
    return new Message(this.client, { ...data, guild_id: this.guildId });
  }

  async sendTyping() {
    await this.client.api.channels.showTyping(this.id);
  }

  async deleteMessages(messages: readonly Message.Resolvable[], reason?: string) {
    const ids = messages.map((message) => Base['~resolveId'](message));
    await this.client.api.channels.bulkDeleteMessages(this.id, ids, { reason });
  }
}
