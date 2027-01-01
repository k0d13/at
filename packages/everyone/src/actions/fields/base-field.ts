import type { ModalSubmitInteraction, Payload } from 'atsomeone';
import {
  type APIComponentInLabel,
  type APILabelComponent,
  ComponentType,
  type TextInputStyle,
} from 'discord-api-types/v10';
import { Choice } from '../choice.js';
import { Selected } from '../selected.js';

export namespace BaseField {
  /** Component types supported by modal fields. */
  export type Type = APIComponentInLabel['type'];

  type Raw<Kind extends Type> = Extract<APIComponentInLabel, { type: Kind }>;

  /** Configuration shared by modal fields. */
  export type Data<Kind extends Type> = Payload.Body<
    Omit<
      Raw<Kind>,
      'type' | 'id' | 'custom_id' | 'label' | 'style' | 'options' | 'disabled' | 'channel_types'
    >
  > & { label: string; description?: string };

  /** Configuration for a field with predefined choices. */
  export type ChoiceData<Kind extends Type, Value extends string = string> = Data<Kind> & {
    choices: readonly Choice.Data<Value>[];
    /** Values of the initially selected choices, replacing any `default` set on them. */
    selected?: Selected.Some<Choice.Known<NoInfer<Value>>>;
  };

  /** Configuration for a field that lists one kind of resource. */
  export type ResourceData<
    Kind extends Type,
    Resolvable extends Selected.Resolvable,
  > = Data<Kind> & {
    /** Initially selected entries, as objects or IDs. Replaces `defaultValues`. */
    selected?: Selected.Some<Resolvable>;
  };

  /** Text input configuration. */
  export type TextData = Data<ComponentType.TextInput> & { style?: TextInputStyle };

  /** Configuration that `Modal.with` can override. An empty list of choices accepts any. */
  export type Overrides<Self extends BaseField> = Partial<
    Self['~data'] extends { choices: readonly Choice.Data<never>[] }
      ? Omit<Self['~data'], 'choices'> & { choices: readonly Choice.Data[] }
      : Self['~data']
  >;

  /** Submitted value inferred from a modal field. */
  export type Value<Self extends BaseField> = ReturnType<Self['~read']>;
}

/** Base class for modal inputs. Fields are required by default. */
export abstract class BaseField<
  Kind extends BaseField.Type = BaseField.Type,
  Data extends BaseField.Data<any> = BaseField.Data<Kind>,
> {
  abstract readonly type: Kind;
  readonly '~data': Data;

  constructor(data: Data) {
    this['~data'] = data;
  }

  abstract '~read'(
    value: ModalSubmitInteraction.Value,
    interaction: ModalSubmitInteraction,
  ): unknown;

  '~write'(customId: string, overrides: Partial<Data> = {}) {
    const { label, description, choices, selected, ...data } = {
      ...this['~data'],
      ...overrides,
    } as Data & {
      choices?: readonly Choice.Data[];
      selected?: Selected.Some<any>;
    };

    return {
      type: ComponentType.Label,
      label,
      description,
      component: {
        ...data,
        type: this.type,
        customId,
        ...(choices
          ? { options: Choice['~write'](choices, selected) }
          : selected !== undefined && { defaultValues: Selected['~write'](this.type, selected) }),
      },
    } as Payload.Body<APILabelComponent>;
  }
}
