import type { APISelectMenuComponent } from 'discord-api-types/v10';
import { Component } from './component.js';

export abstract class SelectComponent<
  D extends APISelectMenuComponent = APISelectMenuComponent,
> extends Component<D> {
  get customId() {
    return this['~data'].custom_id;
  }
  get placeholder() {
    return this['~data'].placeholder;
  }
  get minValues() {
    return this['~data'].min_values ?? 1;
  }
  get maxValues() {
    return this['~data'].max_values ?? 1;
  }
  get disabled() {
    return this['~data'].disabled ?? false;
  }
}
