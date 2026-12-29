import type { ModalInteraction, Payload } from 'bitzer';
import {
  type APIComponentInLabel,
  type APILabelComponent,
  ComponentType,
  type TextInputStyle,
} from 'discord-api-types/v10';
import { Choice } from '../choice.js';

export namespace Field {
  export type Type = APIComponentInLabel['type'];

  type Raw<T extends Type> = Extract<APIComponentInLabel, { type: T }>;
  export type Data<T extends Type> = Payload.Body<
    Omit<Raw<T>, 'type' | 'id' | 'custom_id' | 'label' | 'style' | 'options' | 'disabled'>
  > & { label: string; description?: string };
  export type ChoiceData<T extends Type> = Data<T> & { choices: readonly Choice.Data[] };
  export type TextData = Data<ComponentType.TextInput> & { style?: TextInputStyle };

  // What a modal is given for one
  export type Value<F extends Field> = ReturnType<F['~read']>;
}

// Unlike the options of a command, Discord requires these to be filled in unless told otherwise
export abstract class Field<
  T extends Field.Type = Field.Type,
  D extends Field.Data<any> = Field.Data<any>,
> {
  abstract readonly type: T;
  readonly '~data': D;

  constructor(data: D) {
    this['~data'] = data;
  }

  abstract '~read'(value: ModalInteraction.Value, interaction: ModalInteraction): unknown;

  '~write'(customId: string, overrides: Partial<D> = {}) {
    const { label, description, choices, ...data } = {
      ...this['~data'],
      ...overrides,
    } as D & Partial<Field.ChoiceData<any>>;

    return {
      type: ComponentType.Label,
      label,
      description,
      component: {
        ...data,
        type: this.type,
        customId,
        options: choices?.map((choice) => Choice.write(choice)),
      },
    } as Payload.Body<APILabelComponent>;
  }
}
