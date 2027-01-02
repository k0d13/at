import type { BaseImageURLOptions } from '@discordjs/rest';
import type { ChannelType } from 'discord-api-types/v10';
import { TextChannel } from './text-channel.js';

/** Group direct message channel. */
export class GroupDMChannel extends TextChannel<ChannelType.GroupDM> {
  get applicationId() {
    return this[' data'].application_id;
  }

  get managed() {
    return this[' data'].managed;
  }

  get icon() {
    return this[' data'].icon;
  }

  get ownerId() {
    return this[' data'].owner_id;
  }

  iconUrl(options?: BaseImageURLOptions) {
    return this.icon ? this.client.rest.cdn.channelIcon(this.id, this.icon, options) : undefined;
  }

  get recipients() {
    return (this[' data'].recipients ?? []).map((user) => this.client.users[' get'](user));
  }
}
