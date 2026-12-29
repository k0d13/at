import type { APITextDisplayComponent } from 'discord-api-types/v10';
import { Component } from './component.js';

export class TextDisplayComponent extends Component<APITextDisplayComponent> {
  override toString() {
    return this.content;
  }

  get content() {
    return this['~data'].content;
  }
}
