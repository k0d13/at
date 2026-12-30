import type { APIMessageComponentEmoji } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { PartialEmoji } from '../emoji.js';
import type { Component } from './component.js';

/** Shared component properties and fallback representation for unrecognised component types. */
export class BaseComponent<Data extends Component.Data = Component.Data> {
  readonly client: Client;
  readonly '~data': Data;

  constructor(client: Client, data: Data) {
    this.client = client;
    this['~data'] = data;
  }

  // Preserve the original payload so the component can be sent again
  toJSON() {
    return this['~data'];
  }

  get type(): Data['type'] {
    return this['~data'].type;
  }

  /** Numeric component ID within the message. Interactions use a separate custom ID. */
  get id() {
    return this['~data'].id;
  }

  get '~children'(): Component[] {
    return [];
  }

  '~emoji'(data: APIMessageComponentEmoji | undefined) {
    if (!data) return undefined;
    const { id = null, name = null, animated } = data;
    return new PartialEmoji(this.client, { id, name, animated });
  }
}
