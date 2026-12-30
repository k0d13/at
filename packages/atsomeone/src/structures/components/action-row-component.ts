import type { APIActionRowComponent, APIComponentInMessageActionRow } from 'discord-api-types/v10';
import { BaseComponent } from './base-component.js';
import { Component } from './component.js';

/** An action row containing buttons or a select menu. */
export class ActionRowComponent extends BaseComponent<
  APIActionRowComponent<APIComponentInMessageActionRow>
> {
  get components(): Component.Of<APIComponentInMessageActionRow>[] {
    return this['~data'].components.map((data) => Component.create(this.client, data));
  }

  override get '~children'(): Component[] {
    return this.components;
  }
}
