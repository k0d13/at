import type { ModalInteraction, Payload } from 'atsomeone';
import {
  type APIComponentInLabel,
  type APILabelComponent,
  ComponentType,
  type TextInputStyle,
} from 'discord-api-types/v10';
import { Choice } from '../choice.js';

export namespace BaseField {
  /** The types of component a modal field can be. */
  export type Type = APIComponentInLabel['type'];

  type Raw<Kind extends Type> = Extract<APIComponentInLabel, { type: Kind }>;

  /** What a field is made with. */
  export type Data<Kind extends Type> = Payload.Body<
    Omit<Raw<Kind>, 'type' | 'id' | 'custom_id' | 'label' | 'style' | 'options' | 'disabled'>
  > & { label: string; description?: string };

  /** What a field with choices is made with. */
  export type ChoiceData<Kind extends Type> = Data<Kind> & { choices: readonly Choice.Data[] };

  /** What a text field is made with. */
  export type TextData = Data<ComponentType.TextInput> & { style?: TextInputStyle };

  /** What a modal is given for a field. */
  export type Value<Self extends BaseField> = ReturnType<Self['~read']>;
}

/**
 * Something a modal asks for.
 *
 * Unlike the options of a command, Discord requires these to be filled in unless told otherwise.
 */
export abstract class BaseField<
  Kind extends BaseField.Type = BaseField.Type,
  Data extends BaseField.Data<any> = BaseField.Data<Kind>,
> {
  abstract readonly type: Kind;
  readonly '~data': Data;

  constructor(data: Data) {
    this['~data'] = data;
  }

  abstract '~read'(value: ModalInteraction.Value, interaction: ModalInteraction): unknown;

  '~write'(customId: string, overrides: Partial<Data> = {}) {
    const { label, description, choices, ...data } = {
      ...this['~data'],
      ...overrides,
    } as Data & Partial<BaseField.ChoiceData<any>>;

    return {
      type: ComponentType.Label,
      label,
      description,
      component: {
        ...data,
        type: this.type,
        customId,
        options: choices?.map((choice) => Choice['~write'](choice)),
      },
    } as Payload.Body<APILabelComponent>;
  }
}
