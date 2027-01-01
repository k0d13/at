import type { ChannelType } from 'discord-api-types/v10';
import { MessageManager } from '#/managers/message-manager.js';
import { Message } from '../message.js';
import { BaseChannel } from './base-channel.js';

/** A channel that supports messages, even when its specific type is unknown. */
export class TextChannel<
  Type extends ChannelType | undefined = ChannelType | undefined,
> extends BaseChannel<Type> {
  get messages(): MessageManager {
    return this['~keep']('messages', new MessageManager(this));
  }

  get lastMessageId() {
    return this['~data'].last_message_id ?? undefined;
  }

  get lastPinAt() {
    const pinned = this['~data'].last_pin_timestamp;
    return pinned ? new Date(pinned) : undefined;
  }

  /** Sends a message to this channel. */
  async send(options: Message.Options) {
    const data = await this.client.api.channels //
      .createMessage(this.id, Message['~body'](options));
    return this.client['~messages'].add({ ...data, guild_id: this.guildId });
  }

  /** Displays the bot's typing indicator in this channel. */
  async sendTyping() {
    await this.client.api.channels.showTyping(this.id);
  }
}
