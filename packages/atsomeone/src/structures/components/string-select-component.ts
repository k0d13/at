import type { APIStringSelectComponent } from 'discord-api-types/v10';
import { SelectComponent } from './select-component.js';

/** A select menu of options the bot wrote. */
export class StringSelectComponent extends SelectComponent<APIStringSelectComponent> {
  get options() {
    return this['~data'].options.map((option) => ({
      label: option.label,
      value: option.value,
      description: option.description,
      emoji: this['~emoji'](option.emoji),
      default: option.default ?? false,
    }));
  }
}
