import type { APIAutoPopulatedSelectMenuComponent } from 'discord-api-types/v10';
import { SelectComponent } from './select-component.js';

/** A select menu that Discord fills in, so it only has what was picked to begin with. */
export abstract class AutoSelectComponent<
  Data extends APIAutoPopulatedSelectMenuComponent = APIAutoPopulatedSelectMenuComponent,
> extends SelectComponent<Data> {
  get defaultValues(): NonNullable<Data['default_values']> | [] {
    return this['~data'].default_values ?? [];
  }
}
