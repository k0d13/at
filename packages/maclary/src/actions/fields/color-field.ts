import type { ModalInteraction } from 'bitzer';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

export class ColorField<const IsRequired extends boolean = true> extends BaseField<
  ComponentType.ColorPicker,
  BaseField.Data<ComponentType.ColorPicker> & { required?: IsRequired }
> {
  readonly type = ComponentType.ColorPicker;

  // As one number, the same as an embed takes
  '~read'(value: ModalInteraction.Value) {
    return (value ?? undefined) as IsRequired extends true ? number : number | undefined;
  }
}
