import type { APISectionAccessoryComponent, APISectionComponent } from 'discord-api-types/v10';
import { Component } from './component.js';
import { Components } from './components.js';
import { TextDisplayComponent } from './text-display-component.js';

export class SectionComponent extends Component<APISectionComponent> {
  get components() {
    return this['~data'].components.map((data) => new TextDisplayComponent(this.client, data));
  }

  // What is beside the text
  get accessory(): Components.Of<APISectionAccessoryComponent> {
    return Components.create(this.client, this['~data'].accessory);
  }

  override get '~children'(): Component[] {
    return [...this.components, this.accessory];
  }
}
