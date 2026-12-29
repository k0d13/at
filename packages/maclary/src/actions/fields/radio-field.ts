import type { ModalInteraction } from 'bitzer';
import { ComponentType } from 'discord-api-types/v10';
import { Field } from './field.js';

export class RadioField<const R extends boolean = true> extends Field<
  ComponentType.RadioGroup,
  Field.ChoiceData<ComponentType.RadioGroup> & { required?: R }
> {
  readonly type = ComponentType.RadioGroup;

  '~read'(value: ModalInteraction.Value) {
    return (value ?? undefined) as R extends true ? string : string | undefined;
  }
}
