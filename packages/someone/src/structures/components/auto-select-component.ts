import type { APIAutoPopulatedSelectMenuComponent } from 'discord-api-types/v10';
import { SelectComponent } from './select-component.js';

/** A select menu populated by Discord. The message includes only the initial selections. */
export abstract class AutoSelectComponent<
  Data extends APIAutoPopulatedSelectMenuComponent = APIAutoPopulatedSelectMenuComponent,
> extends SelectComponent<Data> {
  get defaultValues(): NonNullable<Data['default_values']> | [] {
    return this['~data'].default_values ?? [];
  }
}
