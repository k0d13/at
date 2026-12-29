import type { ModalInteraction } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/**
 * A colour picker in a modal, giving the colour as one number, the same as an embed takes.
 *
 * Discord has colour pickers in preview, so a bot may not be able to use one yet.
 */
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
