import type { ModalInteraction } from 'bitzer';
import { ComponentType } from 'discord-api-types/v10';
import { Field } from './field.js';

export class CheckboxField extends Field<
  ComponentType.Checkbox,
  Field.Data<ComponentType.Checkbox>
> {
  readonly type = ComponentType.Checkbox;

  '~read'(value: ModalInteraction.Value) {
    return value === true;
  }
}
