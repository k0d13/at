import { type APISeparatorComponent, SeparatorSpacingSize } from 'discord-api-types/v10';
import { Component } from './component.js';

export class SeparatorComponent extends Component<APISeparatorComponent> {
  // Whether there is a line, or only a gap
  get divider() {
    return this['~data'].divider ?? true;
  }
  get spacing() {
    return this['~data'].spacing ?? SeparatorSpacingSize.Small;
  }
}
