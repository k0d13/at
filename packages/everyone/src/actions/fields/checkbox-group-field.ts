import type { ModalSubmitInteraction } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import type { Choice } from '../choice.js';
import { BaseField } from './base-field.js';

/** Returns the values of all selected checkboxes. */
export class CheckboxGroupField<const Value extends string = string> extends BaseField<
  ComponentType.CheckboxGroup,
  BaseField.ChoiceData<ComponentType.CheckboxGroup, Value>
> {
  readonly type = ComponentType.CheckboxGroup;

  '~read'(value: ModalSubmitInteraction.Value) {
    return (value ?? []) as Choice.Known<Value>[];
  }
}
