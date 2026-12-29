import type { APIActionRowComponent, APIComponentInMessageActionRow } from 'discord-api-types/v10';
import { Component } from './component.js';
import { Components } from './components.js';

export class ActionRowComponent extends Component<
  APIActionRowComponent<APIComponentInMessageActionRow>
> {
  get components(): Components.Of<APIComponentInMessageActionRow>[] {
    return this['~data'].components.map((data) => Components.create(this.client, data));
  }

  override get '~children'(): Component[] {
    return this.components;
  }
}
