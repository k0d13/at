import type { ModalSubmitInteraction } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import type { Choice } from '../choice.js';
import { BaseField } from './base-field.js';

/** Returns the selected values from a predefined list. */
export class StringSelectField<const Value extends string = string> extends BaseField<
  ComponentType.StringSelect,
  BaseField.ChoiceData<ComponentType.StringSelect, Value>
> {
  readonly type = ComponentType.StringSelect;

  '~read'(value: ModalSubmitInteraction.Value) {
    return (value ?? []) as Choice.Known<Value>[];
  }
}
