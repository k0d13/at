import type { ModalInteraction } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** Returns the values of all selected checkboxes. */
export class CheckboxGroupField extends BaseField<
  ComponentType.CheckboxGroup,
  BaseField.ChoiceData<ComponentType.CheckboxGroup>
> {
  readonly type = ComponentType.CheckboxGroup;

  '~read'(value: ModalInteraction.Value) {
    return (value ?? []) as string[];
  }
}
