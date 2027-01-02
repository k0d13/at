import type { ModalSubmitInteraction } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** Returns `true` when the checkbox is selected. */
export class CheckboxField extends BaseField<ComponentType.Checkbox> {
  readonly type = ComponentType.Checkbox;

  ' read'(value: ModalSubmitInteraction.Value) {
    return value === true;
  }
}
