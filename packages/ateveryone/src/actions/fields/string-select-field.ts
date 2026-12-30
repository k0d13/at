import type { ModalInteraction } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** Returns the selected values from a predefined list. */
export class StringSelectField extends BaseField<
  ComponentType.StringSelect,
  BaseField.ChoiceData<ComponentType.StringSelect>
> {
  readonly type = ComponentType.StringSelect;

  '~read'(value: ModalInteraction.Value) {
    return (value ?? []) as string[];
  }
}
