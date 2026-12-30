import type { APIChannelSelectComponent } from 'discord-api-types/v10';
import { AutoSelectComponent } from './auto-select-component.js';

/** A channel selection menu. */
export class ChannelSelectComponent extends AutoSelectComponent<APIChannelSelectComponent> {
  /** Allowed channel types, or `undefined` for all types. */
  get channelTypes() {
    return this['~data'].channel_types;
  }
}
