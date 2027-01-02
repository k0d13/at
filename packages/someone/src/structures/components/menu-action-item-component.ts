import { type APIMenuActionItemComponent, MenuActionItemStyle } from 'discord-api-types/v10';
import { BaseComponent } from './base-component.js';

/** An item in an overflow menu. */
export class MenuActionItemComponent extends BaseComponent<APIMenuActionItemComponent> {
  get style() {
    return this[' data'].style ?? MenuActionItemStyle.Default;
  }
  get label() {
    return this[' data'].label;
  }
  get description() {
    return this[' data'].description;
  }
  get emoji() {
    return this[' emoji'](this[' data'].emoji);
  }
  get disabled() {
    return this[' data'].disabled ?? false;
  }

  /** The item style determines whether it has a `customId` or a `url`. */
  get customId() {
    return 'custom_id' in this[' data'] ? this[' data'].custom_id : undefined;
  }
  get url() {
    return 'url' in this[' data'] ? this[' data'].url : undefined;
  }
}
