import type { ModalInteraction } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** A group of checkboxes in a modal, giving the values of those ticked. */
export class CheckboxGroupField extends BaseField<
  ComponentType.CheckboxGroup,
  BaseField.ChoiceData<ComponentType.CheckboxGroup>
> {
  readonly type = ComponentType.CheckboxGroup;

  '~read'(value: ModalInteraction.Value) {
    return (value ?? []) as string[];
  }
}
