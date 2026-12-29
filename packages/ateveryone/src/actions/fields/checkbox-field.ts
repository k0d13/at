import type { ModalInteraction } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** A single checkbox in a modal, giving whether it was ticked. */
export class CheckboxField extends BaseField<
  ComponentType.Checkbox,
  BaseField.Data<ComponentType.Checkbox>
> {
  readonly type = ComponentType.Checkbox;

  '~read'(value: ModalInteraction.Value) {
    return value === true;
  }
}
