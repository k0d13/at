import type { ModalInteraction } from 'bitzer';
import { ComponentType } from 'discord-api-types/v10';
import { Field } from './field.js';

export class StringSelectField extends Field<
  ComponentType.StringSelect,
  Field.ChoiceData<ComponentType.StringSelect>
> {
  readonly type = ComponentType.StringSelect;

  '~read'(value: ModalInteraction.Value) {
    return (value ?? []) as string[];
  }
}
