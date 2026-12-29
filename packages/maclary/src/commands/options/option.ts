import type { AutocompleteInteraction, CommandOptions, Payload } from 'bitzer';
import type {
  APIApplicationCommandBasicOption,
  APIApplicationCommandOptionChoice,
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
  // Middlewares do not run around this, as nothing can be said to someone still typing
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
