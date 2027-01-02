import type { ModalSubmitInteraction } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import type { Choice } from '../choice.js';
import { BaseField } from './base-field.js';

/** Returns the value of the selected radio button. */
export class RadioField<
  const IsRequired extends boolean = true,
  const Value extends string = string,
> extends BaseField<
  ComponentType.RadioGroup,
  BaseField.ChoiceData<ComponentType.RadioGroup, Value> & { required?: IsRequired }
> {
  readonly type = ComponentType.RadioGroup;

  ' read'(value: ModalSubmitInteraction.Value) {
    return (value ?? undefined) as IsRequired extends true
      ? Choice.Known<Value>
      : Choice.Known<Value> | undefined;
  }
}
