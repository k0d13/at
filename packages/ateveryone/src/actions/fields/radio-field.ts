import type { ModalInteraction } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** A group of radio buttons in a modal, giving the value of the one picked. */
export class RadioField<const IsRequired extends boolean = true> extends BaseField<
  ComponentType.RadioGroup,
  BaseField.ChoiceData<ComponentType.RadioGroup> & { required?: IsRequired }
> {
  readonly type = ComponentType.RadioGroup;

  '~read'(value: ModalInteraction.Value) {
    return (value ?? undefined) as IsRequired extends true ? string : string | undefined;
  }
}
