import type { ChannelType } from 'discord-api-types/v10';
import { TextChannel } from './text-channel.js';

/** Direct message channel with one user. */
export class DMChannel extends TextChannel<ChannelType.DM> {
  /** Other participant, if Discord supplied one. */
  get recipient() {
    const [user] = this['~data'].recipients ?? [];
    return user && this.client.users['~get'](user);
  }
}
