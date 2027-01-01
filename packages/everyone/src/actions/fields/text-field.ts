import type { ModalSubmitInteraction } from 'atsomeone';
import { ComponentType, TextInputStyle } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** Returns the submitted text or `undefined` for an empty input. Defaults to a single line. */
export class TextField<const IsRequired extends boolean = true> extends BaseField<
  ComponentType.TextInput,
  BaseField.TextData & { required?: IsRequired }
> {
  readonly type = ComponentType.TextInput;

  // Discord represents a blank text field as an empty string
  '~read'(value: ModalSubmitInteraction.Value) {
    return (value || undefined) as IsRequired extends true ? string : string | undefined;
  }

  override '~write'(
    customId: string,
    overrides?: Partial<BaseField.TextData & { required?: IsRequired }>,
  ) {
    const style = overrides?.style ?? this['~data'].style ?? TextInputStyle.Short;
    return super['~write'](customId, { ...overrides, style } as typeof overrides);
  }
}
