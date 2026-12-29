import type { Snowflake } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Message, PartialMessage } from '#/structures/message.js';
import { BaseManager } from './base-manager.js';

/** The messages the client has seen. To fetch one, use the channel it is in. */
export class MessageManager extends BaseManager<Message, PartialMessage> {
  constructor(client: Client) {
    super(client, client['~limits'].messages);
  }

  '~idOf'(data: Message.Data) {
    return data.id;
  }
  '~create'(data: Message.Data) {
    return new Message(this.client, data);
  }

  // The cached one, or else a partial of what is known
  '~get'(data: PartialMessage.Data): Message | PartialMessage {
    return this.cache.get(data.id) ?? new PartialMessage(this.client, data);
  }

  // They go with their channel, without an event of their own
  '~removeIn'(channelId: Snowflake) {
    for (const message of this.cache.values())
      if (message.channelId === channelId) this['~remove'](message.id);
  }
}
