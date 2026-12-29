import type { ModalInteraction } from 'bitzer';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

export class CheckboxGroupField extends BaseField<
  ComponentType.CheckboxGroup,
  BaseField.ChoiceData<ComponentType.CheckboxGroup>
> {
  readonly type = ComponentType.CheckboxGroup;

  '~read'(value: ModalInteraction.Value) {
    return (value ?? []) as string[];
  }
}
