import type { APISelectMenuComponent } from 'discord-api-types/v10';
import { BaseComponent } from './base-component.js';

/** Properties shared by all select menus. */
export abstract class SelectComponent<
  Data extends APISelectMenuComponent = APISelectMenuComponent,
> extends BaseComponent<Data> {
  get customId() {
    return this[' data'].custom_id;
  }
  get placeholder() {
    return this[' data'].placeholder;
  }
  get minValues() {
    return this[' data'].min_values ?? 1;
  }
  get maxValues() {
    return this[' data'].max_values ?? 1;
  }
  get disabled() {
    return this[' data'].disabled ?? false;
  }
}
