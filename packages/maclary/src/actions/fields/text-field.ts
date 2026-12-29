import type { ModalInteraction } from 'bitzer';
import { ComponentType, TextInputStyle } from 'discord-api-types/v10';
import { Field } from './field.js';

export class TextField<const R extends boolean = true> extends Field<
  ComponentType.TextInput,
  Field.TextData & { required?: R }
> {
  readonly type = ComponentType.TextInput;

  // Discord sends nothing written as an empty string
  '~read'(value: ModalInteraction.Value) {
    return (value || undefined) as R extends true ? string : string | undefined;
  }

  override '~write'(customId: string, overrides?: Partial<Field.TextData & { required?: R }>) {
    const style = overrides?.style ?? this['~data'].style ?? TextInputStyle.Short;
    return super['~write'](customId, { ...overrides, style } as typeof overrides);
  }
}
