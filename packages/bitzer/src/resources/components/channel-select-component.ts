import type { APIChannelSelectComponent } from 'discord-api-types/v10';
import { AutoSelectComponent } from './auto-select-component.js';

export class ChannelSelectComponent extends AutoSelectComponent<APIChannelSelectComponent> {
  // Undefined if any type can be picked
  get channelTypes() {
    return this['~data'].channel_types;
  }
}
