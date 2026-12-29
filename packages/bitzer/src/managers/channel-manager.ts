import type { Client } from '#/client/client.js';
import { Channel, PartialChannel } from '#/structures/channel.js';
import { BaseManager } from './base-manager.js';

export class ChannelManager extends BaseManager<Channel, PartialChannel> {
  constructor(client: Client) {
    super(client, client['~limits'].channels);
  }

  protected '~idOf'(data: Channel.Data) {
    return data.id;
  }
  protected '~create'(data: Channel.Data) {
    return new Channel(this.client, data);
  }

  // The cached one, or else a partial of what is known
  '~get'(data: PartialChannel.Data): Channel | PartialChannel {
    return this.cache.get(data.id) ?? new PartialChannel(this.client, data);
  }

  async fetch(resolvable: Channel.Resolvable) {
    return this['~add'](await this.client.api.channels.get(this.resolveId(resolvable)));
  }
}
