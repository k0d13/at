import type { APISectionAccessoryComponent, APISectionComponent } from 'discord-api-types/v10';
import { BaseComponent } from './base-component.js';
import { Component } from './component.js';
import { TextDisplayComponent } from './text-display-component.js';

/** Text components displayed alongside an accessory. */
export class SectionComponent extends BaseComponent<APISectionComponent> {
  get components() {
    return this['~data'].components.map((data) => new TextDisplayComponent(this.client, data));
  }

  /** Accessory displayed beside the section text. */
  get accessory(): Component.Of<APISectionAccessoryComponent> {
    return Component.create(this.client, this['~data'].accessory);
  }

  override get '~children'(): Component[] {
    return [...this.components, this.accessory];
  }
}
