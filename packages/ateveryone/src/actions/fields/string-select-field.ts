import type { ModalInteraction } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** A menu of choices in a modal, giving the values of those picked. */
export class StringSelectField extends BaseField<
  ComponentType.StringSelect,
  BaseField.ChoiceData<ComponentType.StringSelect>
> {
  readonly type = ComponentType.StringSelect;

  '~read'(value: ModalInteraction.Value) {
    return (value ?? []) as string[];
  }
}
