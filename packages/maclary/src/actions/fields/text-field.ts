import type { ModalInteraction } from 'bitzer';
import { ComponentType, TextInputStyle } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

export class TextField<const IsRequired extends boolean = true> extends BaseField<
  ComponentType.TextInput,
  BaseField.TextData & { required?: IsRequired }
> {
  readonly type = ComponentType.TextInput;

  // Discord sends nothing written as an empty string
  '~read'(value: ModalInteraction.Value) {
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
