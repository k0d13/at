import type { CommandOptions, Payload } from 'bitzer';
import {
  type APIApplicationCommandBasicOption,
  ApplicationCommandOptionType,
} from 'discord-api-types/v10';

export namespace Option {
  export type Type = keyof CommandOptions.Types;

  type Raw<K extends Type> = Extract<
    APIApplicationCommandBasicOption,
    { type: K; autocomplete?: false }
  >;
  export type Data<K extends Type, R extends boolean> = Payload.Body<
    Omit<Raw<K>, 'type' | 'name' | 'required' | 'autocomplete'>
  > & {
    // What Discord calls it, if that differs from its key
    name?: string;
    required?: R;
  };

  // What a command is given for one
  export type Value<O> =
    O extends Option<infer K, infer R>
      ? R extends true
        ? CommandOptions.Types[K]
        : CommandOptions.Types[K] | undefined
      : never;
}

export abstract class Option<K extends Option.Type = Option.Type, R extends boolean = boolean> {
  abstract readonly type: K;
  readonly name: string | undefined;
  readonly required: R;
  readonly '~data': Option.Data<K, R>;

  constructor(data: Option.Data<K, R>) {
    this.name = data.name;
    this.required = (data.required ?? false) as R;
    this['~data'] = data;
  }

  toJSON() {
    return { ...this['~data'], type: this.type };
  }
}

export class StringOption<const R extends boolean = false> extends Option<
  ApplicationCommandOptionType.String,
  R
> {
  readonly type = ApplicationCommandOptionType.String;
}

export class IntegerOption<const R extends boolean = false> extends Option<
  ApplicationCommandOptionType.Integer,
  R
> {
  readonly type = ApplicationCommandOptionType.Integer;
}

export class NumberOption<const R extends boolean = false> extends Option<
  ApplicationCommandOptionType.Number,
  R
> {
  readonly type = ApplicationCommandOptionType.Number;
}

export class BooleanOption<const R extends boolean = false> extends Option<
  ApplicationCommandOptionType.Boolean,
  R
> {
  readonly type = ApplicationCommandOptionType.Boolean;
}

export class UserOption<const R extends boolean = false> extends Option<
  ApplicationCommandOptionType.User,
  R
> {
  readonly type = ApplicationCommandOptionType.User;
}

export class RoleOption<const R extends boolean = false> extends Option<
  ApplicationCommandOptionType.Role,
  R
> {
  readonly type = ApplicationCommandOptionType.Role;
}

export class ChannelOption<const R extends boolean = false> extends Option<
  ApplicationCommandOptionType.Channel,
  R
> {
  readonly type = ApplicationCommandOptionType.Channel;
}

export class MentionableOption<const R extends boolean = false> extends Option<
  ApplicationCommandOptionType.Mentionable,
  R
> {
  readonly type = ApplicationCommandOptionType.Mentionable;
}

export class AttachmentOption<const R extends boolean = false> extends Option<
  ApplicationCommandOptionType.Attachment,
  R
> {
  readonly type = ApplicationCommandOptionType.Attachment;
}
