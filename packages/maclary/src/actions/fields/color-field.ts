import type { ModalInteraction } from 'bitzer';
import { ComponentType } from 'discord-api-types/v10';
import { Field } from './field.js';

export class ColorField<const R extends boolean = true> extends Field<
  ComponentType.ColorPicker,
  Field.Data<ComponentType.ColorPicker> & { required?: R }
> {
  readonly type = ComponentType.ColorPicker;

  // As one number, the same as an embed takes
  '~read'(value: ModalInteraction.Value) {
    return (value ?? undefined) as R extends true ? number : number | undefined;
  }
}
