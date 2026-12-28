import type { AutocompleteInteraction, CommandOptions, Payload } from 'bitzer';
import {
  type APIApplicationCommandBasicOption,
  type APIApplicationCommandOptionChoice,
  ApplicationCommandOptionType,
} from 'discord-api-types/v10';

export namespace Option {
  export type Type = keyof CommandOptions.Types;

  type Suggestable =
    | ApplicationCommandOptionType.String
    | ApplicationCommandOptionType.Integer
    | ApplicationCommandOptionType.Number;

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
  } & (K extends Suggestable ? Autocomplete<K> : {});

  // Just a string or number when what is shown is also the value
  export type Choice<V extends string | number> =
    | V
    | Payload.Body<APIApplicationCommandOptionChoice<V>>;
  // An option can have this or choices, not both
  type Autocomplete<K extends Suggestable> =
    | { autocomplete?: undefined }
    | { autocomplete: Suggest<CommandOptions.Types[K]>; choices?: undefined };
  // Preconditions are not checked first, as nothing can be said to someone still typing
  export type Suggest<V extends string | number> = (
    interaction: AutocompleteInteraction,
    typed: string,
  ) => readonly Choice<V>[] | Promise<readonly Choice<V>[]>;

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
  readonly '~data': Option.Data<K, R> & { autocomplete?: Option.Suggest<any> | undefined };

  constructor(data: Option.Data<K, R>) {
    this.name = data.name;
    this.required = (data.required ?? false) as R;
    this['~data'] = data;
  }

  toJSON() {
    const { autocomplete, ...data } = this['~data'];

    return {
      ...data,
      type: this.type,
      autocomplete: autocomplete && true,
    };
  }

  async '~autocomplete'(interaction: AutocompleteInteraction, typed: string) {
    const choices = (await this['~data'].autocomplete?.(interaction, typed)) ?? [];
    // Discord turns away more than this
    const shown = choices.slice(0, 25).map((choice) => {
      return typeof choice === 'object' ? choice : { name: String(choice), value: choice };
    });

    await interaction.respond(shown);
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
