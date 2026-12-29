import { type APISeparatorComponent, SeparatorSpacingSize } from 'discord-api-types/v10';
import { BaseComponent } from './base-component.js';

/** Space between components. */
export class SeparatorComponent extends BaseComponent<APISeparatorComponent> {
  /** Whether there is a line, or only a gap. */
  get divider() {
    return this['~data'].divider ?? true;
  }
  get spacing() {
    return this['~data'].spacing ?? SeparatorSpacingSize.Small;
  }
}
