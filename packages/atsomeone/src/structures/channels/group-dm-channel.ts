import type { ChannelType } from 'discord-api-types/v10';
import { TextChannel } from './text-channel.js';

/** Group direct message channel. */
export class GroupDMChannel extends TextChannel<ChannelType.GroupDM> {
  get ownerId() {
    return this['~data'].owner_id;
  }

  get recipients() {
    return (this['~data'].recipients ?? []).map((user) => this.client.users['~get'](user));
  }
}
