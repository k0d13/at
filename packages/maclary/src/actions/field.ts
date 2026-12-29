import type {
  CommandOptions,
  ModalInteraction,
  PartialChannel,
  PartialRole,
  Payload,
  User,
} from 'bitzer';
import {
  type ApplicationCommandOptionType,
  type APIComponentInLabel,
  type APILabelComponent,
  ComponentType,
  TextInputStyle,
} from 'discord-api-types/v10';
import { Choice } from './choice.js';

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

export class RadioField<const R extends boolean = true> extends Field<
  ComponentType.RadioGroup,
  Field.ChoiceData<ComponentType.RadioGroup> & { required?: R }
> {
  readonly type = ComponentType.RadioGroup;

  '~read'(value: ModalInteraction.Value) {
    return (value ?? undefined) as R extends true ? string : string | undefined;
  }
}

export class ColorField<const R extends boolean = true> extends Field<
  ComponentType.ColorPicker,
  Field.Data<ComponentType.ColorPicker> & { required?: R }
> {
  readonly type = ComponentType.ColorPicker;

  // As one number, the same as an embed takes
  '~read'(value: ModalInteraction.Value) {
    return (value ?? undefined) as R extends true ? number : number | undefined;
  }
}

export class CheckboxField extends Field<
  ComponentType.Checkbox,
  Field.Data<ComponentType.Checkbox>
> {
  readonly type = ComponentType.Checkbox;

  '~read'(value: ModalInteraction.Value) {
    return value === true;
  }
}

export class CheckboxGroupField extends Field<
  ComponentType.CheckboxGroup,
  Field.ChoiceData<ComponentType.CheckboxGroup>
> {
  readonly type = ComponentType.CheckboxGroup;

  '~read'(value: ModalInteraction.Value) {
    return (value ?? []) as string[];
  }
}

export class StringSelectField extends Field<
  ComponentType.StringSelect,
  Field.ChoiceData<ComponentType.StringSelect>
> {
  readonly type = ComponentType.StringSelect;

  '~read'(value: ModalInteraction.Value) {
    return (value ?? []) as string[];
  }
}

export class UserSelectField extends Field<
  ComponentType.UserSelect,
  Field.Data<ComponentType.UserSelect>
> {
  readonly type = ComponentType.UserSelect;

  '~read'(value: ModalInteraction.Value, { resolved }: ModalInteraction): User[] {
    const ids = (value ?? []) as string[];
    return ids.map((id) => resolved.user(id)).filter((user) => user !== undefined);
  }
}

export class RoleSelectField extends Field<
  ComponentType.RoleSelect,
  Field.Data<ComponentType.RoleSelect>
> {
  readonly type = ComponentType.RoleSelect;

  '~read'(value: ModalInteraction.Value, { resolved }: ModalInteraction): PartialRole[] {
    const ids = (value ?? []) as string[];
    return ids.map((id) => resolved.role(id)).filter((role) => role !== undefined);
  }
}

export class MentionableSelectField extends Field<
  ComponentType.MentionableSelect,
  Field.Data<ComponentType.MentionableSelect>
> {
  readonly type = ComponentType.MentionableSelect;

  '~read'(value: ModalInteraction.Value, { resolved }: ModalInteraction): (User | PartialRole)[] {
    const ids = (value ?? []) as string[];
    return ids
      .map((id) => resolved.user(id) ?? resolved.role(id))
      .filter((mentionable) => mentionable !== undefined);
  }
}

export class ChannelSelectField extends Field<
  ComponentType.ChannelSelect,
  Field.Data<ComponentType.ChannelSelect>
> {
  readonly type = ComponentType.ChannelSelect;

  '~read'(value: ModalInteraction.Value, { resolved }: ModalInteraction): PartialChannel[] {
    const ids = (value ?? []) as string[];
    return ids.map((id) => resolved.channel(id)).filter((channel) => channel !== undefined);
  }
}

export class FileField extends Field<
  ComponentType.FileUpload,
  Field.Data<ComponentType.FileUpload>
> {
  readonly type = ComponentType.FileUpload;

  '~read'(value: ModalInteraction.Value, { resolved }: ModalInteraction) {
    const ids = (value ?? []) as string[];

    return ids
      .map(
        (id) =>
          resolved.attachment(id) as
            | CommandOptions.Types[ApplicationCommandOptionType.Attachment]
            | undefined,
      )
      .filter((attachment) => attachment !== undefined);
  }
}
