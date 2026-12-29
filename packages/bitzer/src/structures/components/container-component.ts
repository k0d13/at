import type { APIComponentInContainer, APIContainerComponent } from 'discord-api-types/v10';
import { Component } from './component.js';
import { Components } from './components.js';

export class ContainerComponent extends Component<APIContainerComponent> {
  get components(): Components.Of<APIComponentInContainer>[] {
    return this['~data'].components.map((data) => Components.create(this.client, data));
  }
  get accentColor() {
    return this['~data'].accent_color ?? undefined;
  }
  get spoiler() {
    return this['~data'].spoiler ?? false;
  }

  override get '~children'(): Component[] {
    return this.components;
  }
}
