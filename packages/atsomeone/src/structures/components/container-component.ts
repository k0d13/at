import type { APIComponentInContainer, APIContainerComponent } from 'discord-api-types/v10';
import { BaseComponent } from './base-component.js';
import { Component } from './component.js';

/** Groups components in a container with an optional accent colour. */
export class ContainerComponent extends BaseComponent<APIContainerComponent> {
  get components(): Component.Of<APIComponentInContainer>[] {
    return this['~data'].components.map((data) => Component.create(this.client, data));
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
