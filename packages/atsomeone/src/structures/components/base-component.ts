import type { APIMessageComponentEmoji } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { PartialEmoji } from '../emoji.js';
import type { Component } from './component.js';

/**
 * What every component has.
 *
 * Also what a type of component that `atsomeone` does not know yet is given as.
 */
export class BaseComponent<Data extends Component.Data = Component.Data> {
  readonly client: Client;
  readonly '~data': Data;

  constructor(client: Client, data: Data) {
    this.client = client;
    this['~data'] = data;
  }

  // As Discord sent it, so it can be sent again
  toJSON() {
    return this['~data'];
  }

  get type(): Data['type'] {
    return this['~data'].type;
  }

  /** Its place in the message, unlike the custom id of ones that can be used. */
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
