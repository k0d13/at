import { ComponentType } from 'discord-api-types/v10';
import type { Choice } from '../choice.js';
import type { BaseField } from './base-field.js';
import { ListField } from './list-field.js';

/** Returns the values of all selected checkboxes. */
export class CheckboxGroupField<const Value extends string = string> extends ListField<
  ComponentType.CheckboxGroup,
  Choice.Known<Value>,
  BaseField.ChoiceData<ComponentType.CheckboxGroup, Value>
> {
  readonly type = ComponentType.CheckboxGroup;
}
