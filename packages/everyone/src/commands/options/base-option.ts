import type { AutocompleteInteraction, CommandOptions, Payload } from 'atsomeone';
import type {
  APIApplicationCommandBasicOption,
  APIApplicationCommandOptionChoice,
  ApplicationCommandOptionType,
} from 'discord-api-types/v10';

export namespace BaseOption {
  /** Supported chat input command option types. */
  export type Type = keyof CommandOptions.Types;

  type Suggestable =
    | ApplicationCommandOptionType.String
    | ApplicationCommandOptionType.Integer
    | ApplicationCommandOptionType.Number;

  type Raw<Kind extends Type> = Extract<
    APIApplicationCommandBasicOption,
    { type: Kind; autocomplete?: false }
  >;

  /** Configuration shared by command options. */
  export type Data<
    Kind extends Type,
    IsRequired extends boolean,
    Value = CommandOptions.Types[Kind],
  > = Payload.Body<
    Omit<Raw<Kind>, 'type' | 'name' | 'required' | 'autocomplete' | 'choices' | 'channel_types'>
  > & {
    // Override the option key when the registered name differs
    name?: string;
    required?: IsRequired;
  } & (Kind extends Suggestable ? Autocomplete<Kind, Value> : {});

  /** A predefined choice. A string or number can supply both its label and value. */
  export type Choice<Input extends string | number> =
    | Input
    | (Payload.Body<Omit<APIApplicationCommandOptionChoice, 'value'>> & { value: Input });
  // Discord makes autocomplete and fixed choices mutually exclusive
  type Autocomplete<Kind extends Suggestable, Value> =
    | { autocomplete?: undefined; choices?: readonly Choice<Value & (string | number)>[] }
    | { autocomplete: Suggest<CommandOptions.Types[Kind]>; choices?: undefined };

  /**
   * Suggests values as the user types. Discord displays up to 25 suggestions. Autocomplete bypasses
   * middleware, so filter private results here.
   */
  export type Suggest<Input extends string | number> = (
    interaction: AutocompleteInteraction,
    typed: string,
  ) => readonly Choice<Input>[] | Promise<readonly Choice<Input>[]>;

  /** Value passed to the handler for this option. */
  export type Value<Self> =
    Self extends BaseOption<any, infer IsRequired, infer Value>
      ? IsRequired extends true
        ? Value
        : Value | undefined
      : never;
}

/** Base class for chat input command options. */
export abstract class BaseOption<
  Kind extends BaseOption.Type = BaseOption.Type,
  IsRequired extends boolean = boolean,
  Value = CommandOptions.Types[Kind],
> {
  // Carries the narrowed value type without adding a runtime field
  declare readonly ' value': Value;
  abstract readonly type: Kind;

  /** Name displayed in Discord. Defaults to the property key in `options`. */
  readonly name: string | undefined;

  /** Whether the option is required. Defaults to `false`. */
  readonly required: IsRequired;
  readonly ' data': BaseOption.Data<Kind, IsRequired> & {
    autocomplete?: BaseOption.Suggest<any> | undefined;
    choices?: readonly BaseOption.Choice<any>[] | undefined;
  };

  constructor(data: BaseOption.Data<Kind, IsRequired, Value>) {
    this.name = data.name;
    this.required = (data.required ?? false) as IsRequired;
    // Only the choices are typed more narrowly here
    this[' data'] = data as BaseOption<Kind, IsRequired>[' data'];
  }

  ' write'(key: string) {
    const { autocomplete, choices, ...data } = this[' data'];

    return {
      ...data,
      name: this.name ?? key,
      type: this.type,
      autocomplete: autocomplete && true,
      choices: choices?.map((choice) => this.#writeChoice(choice)),
    };
  }

  async ' autocomplete'(interaction: AutocompleteInteraction, typed: string) {
    const choices = (await this[' data'].autocomplete?.(interaction, typed)) ?? [];
    // Discord accepts at most 25 autocomplete results
    await interaction.respond(choices.slice(0, 25).map((choice) => this.#writeChoice(choice)));
  }

  #writeChoice(choice: BaseOption.Choice<string | number>) {
    return typeof choice === 'object' ? choice : { name: String(choice), value: choice };
  }
}
