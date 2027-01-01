import { ComponentType } from 'discord-api-types/v10';
import type { Choice } from '../choice.js';
import type { BaseField } from './base-field.js';
import { ListField } from './list-field.js';

/** Returns the selected values from a predefined list. */
export class StringSelectField<const Value extends string = string> extends ListField<
  ComponentType.StringSelect,
  Choice.Known<Value>,
  BaseField.ChoiceData<ComponentType.StringSelect, Value>
> {
  readonly type = ComponentType.StringSelect;
}
