import type { ModalInteraction } from 'bitzer';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

export class CheckboxField extends BaseField<
  ComponentType.Checkbox,
  BaseField.Data<ComponentType.Checkbox>
> {
  readonly type = ComponentType.Checkbox;

  '~read'(value: ModalInteraction.Value) {
    return value === true;
  }
}
