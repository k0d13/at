import type { ModalInteraction } from 'bitzer';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

export class StringSelectField extends BaseField<
  ComponentType.StringSelect,
  BaseField.ChoiceData<ComponentType.StringSelect>
> {
  readonly type = ComponentType.StringSelect;

  '~read'(value: ModalInteraction.Value) {
    return (value ?? []) as string[];
  }
}
