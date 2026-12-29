import type { ChannelType } from 'discord-api-types/v10';
import { TextChannel } from './text-channel.js';

export class DMChannel extends TextChannel<ChannelType.DM> {
  // Who it is with
  get recipient() {
    const [user] = this['~data'].recipients ?? [];
    return user && this.client.users['~add'](user);
  }
}
