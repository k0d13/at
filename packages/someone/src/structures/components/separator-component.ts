import { type APISeparatorComponent, SeparatorSpacingSize } from 'discord-api-types/v10';
import { BaseComponent } from './base-component.js';

/** Spacing between components, with an optional divider. */
export class SeparatorComponent extends BaseComponent<APISeparatorComponent> {
  /** Whether the separator includes a visible line. */
  get divider() {
    return this[' data'].divider ?? true;
  }
  get spacing() {
    return this[' data'].spacing ?? SeparatorSpacingSize.Small;
  }
}
