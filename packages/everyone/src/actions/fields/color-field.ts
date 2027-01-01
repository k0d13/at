import type { ModalSubmitInteraction } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/**
 * Returns the selected colour as a numeric RGB value compatible with embeds. Colour pickers are in
 * preview and may be unavailable to some bots.
 */
export class ColorField<const IsRequired extends boolean = true> extends BaseField<
  ComponentType.ColorPicker,
  BaseField.Data<ComponentType.ColorPicker> & { required?: IsRequired }
> {
  readonly type = ComponentType.ColorPicker;

  '~read'(value: ModalSubmitInteraction.Value) {
    return (value ?? undefined) as IsRequired extends true ? number : number | undefined;
  }
}
