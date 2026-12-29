import type { ModalInteraction } from 'bitzer';
import { ComponentType } from 'discord-api-types/v10';
import { Field } from './field.js';

export class CheckboxGroupField extends Field<
  ComponentType.CheckboxGroup,
  Field.ChoiceData<ComponentType.CheckboxGroup>
> {
  readonly type = ComponentType.CheckboxGroup;

  '~read'(value: ModalInteraction.Value) {
    return (value ?? []) as string[];
  }
}
