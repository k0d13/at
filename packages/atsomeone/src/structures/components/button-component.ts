import type { APIButtonComponent } from 'discord-api-types/v10';
import { BaseComponent } from './base-component.js';

/** A button attached to a message. */
export class ButtonComponent extends BaseComponent<APIButtonComponent> {
  get style() {
    return this['~data'].style;
  }
  get label() {
    return 'label' in this['~data'] ? this['~data'].label : undefined;
  }
  get emoji() {
    return 'emoji' in this['~data'] ? this['~emoji'](this['~data'].emoji) : undefined;
  }
  get disabled() {
    return this['~data'].disabled ?? false;
  }

  /** The button style determines which of `customId`, `url` or `productId` is present. */
  get customId() {
    return 'custom_id' in this['~data'] ? this['~data'].custom_id : undefined;
  }
  get url() {
    return 'url' in this['~data'] ? this['~data'].url : undefined;
  }
  get productId() {
    return 'sku_id' in this['~data'] ? this['~data'].sku_id : undefined;
  }
}
