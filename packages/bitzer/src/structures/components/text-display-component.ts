import type { APITextDisplayComponent } from 'discord-api-types/v10';
import { BaseComponent } from './base-component.js';

export class TextDisplayComponent extends BaseComponent<APITextDisplayComponent> {
  override toString() {
    return this.content;
  }

  get content() {
    return this['~data'].content;
  }
}
