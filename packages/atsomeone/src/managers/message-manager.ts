import type { Snowflake } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Message, PartialMessage } from '#/structures/message.js';
import { BaseManager } from './base-manager.js';

/**
 * Messages cached across channels. Use the channel's `fetchMessage` method to retrieve a message by
 * ID.
 */
export class MessageManager extends BaseManager<Message> {
  constructor(client: Client) {
    super(client, client['~limits'].messages);
  }

  '~idOf'(data: Message.Data) {
    return data.id;
  }
  '~create'(data: Message.Data) {
    return new Message(this.client, data);
  }

  // Prefer the cached message and fall back to a partial message
  '~get'(data: PartialMessage.Data): Message | PartialMessage {
    return this.cache.get(data.id) ?? new PartialMessage(this.client, data);
  }

  // Discord deletes a channel's messages without individual deletion events
  '~removeIn'(channelId: Snowflake) {
    for (const message of this.cache.values())
      if (message.channelId === channelId) this['~remove'](message.id);
  }
}
