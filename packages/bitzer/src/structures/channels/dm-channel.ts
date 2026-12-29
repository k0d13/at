import type { ChannelType } from 'discord-api-types/v10';
import { TextChannel } from './text-channel.js';

/** A direct message with one user. */
export class DMChannel extends TextChannel<ChannelType.DM> {
  /** Who it is with. Undefined if Discord did not say. */
  get recipient() {
    const [user] = this['~data'].recipients ?? [];
    return user && this.client.users['~add'](user);
  }
}
