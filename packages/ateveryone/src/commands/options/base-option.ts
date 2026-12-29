import type { AutocompleteInteraction, CommandOptions, Payload } from 'atsomeone';
import type {
  APIApplicationCommandBasicOption,
  APIApplicationCommandOptionChoice,
  ApplicationCommandOptionType,
} from 'discord-api-types/v10';

export namespace BaseOption {
  /** The types of option a command can take. */
  export type Type = keyof CommandOptions.Types;

  type Suggestable =
    | ApplicationCommandOptionType.String
    | ApplicationCommandOptionType.Integer
    | ApplicationCommandOptionType.Number;

  type Raw<Kind extends Type> = Extract<
    APIApplicationCommandBasicOption,
    { type: Kind; autocomplete?: false }
  >;

  /** What an option is made with. */
  export type Data<Kind extends Type, IsRequired extends boolean> = Payload.Body<
    Omit<Raw<Kind>, 'type' | 'name' | 'required' | 'autocomplete' | 'choices'>
  > & {
    // What Discord calls it, if that differs from its key
    name?: string;
    required?: IsRequired;
  } & (Kind extends Suggestable ? Autocomplete<Kind> : {});

  /** Something to pick. Just a string or number when what is shown is also the value. */
  export type Choice<Input extends string | number> =
    | Input
    | Payload.Body<APIApplicationCommandOptionChoice<Input>>;
  // An option can have this or choices, not both
  type Autocomplete<Kind extends Suggestable> =
    | { autocomplete?: undefined; choices?: readonly Choice<CommandOptions.Types[Kind]>[] }
    | { autocomplete: Suggest<CommandOptions.Types[Kind]>; choices?: undefined };

  /**
   * Suggests choices as someone types. Only the first 25 are shown.
   *
   * Middlewares do not run around this, as nothing can be said to someone still typing.
   */
  export type Suggest<Input extends string | number> = (
    interaction: AutocompleteInteraction,
    typed: string,
  ) => readonly Choice<Input>[] | Promise<readonly Choice<Input>[]>;

  /** What a command is given for an option. */
  export type Value<Self> =
    Self extends BaseOption<infer Kind, infer IsRequired>
      ? IsRequired extends true
        ? CommandOptions.Types[Kind]
        : CommandOptions.Types[Kind] | undefined
      : never;
}

/** Something that can be filled in when using a slash command. */
export abstract class BaseOption<
  Kind extends BaseOption.Type = BaseOption.Type,
  IsRequired extends boolean = boolean,
> {
  abstract readonly type: Kind;

  /** What Discord calls it. Its key in `options` when `undefined`. */
  readonly name: string | undefined;

  /** `false` unless given. */
  readonly required: IsRequired;
  readonly '~data': BaseOption.Data<Kind, IsRequired> & {
    autocomplete?: BaseOption.Suggest<any> | undefined;
    choices?: readonly BaseOption.Choice<any>[] | undefined;
  };

  constructor(data: BaseOption.Data<Kind, IsRequired>) {
    this.name = data.name;
    this.required = (data.required ?? false) as IsRequired;
    this['~data'] = data;
  }

  '~write'(key: string) {
    const { autocomplete, choices, ...data } = this['~data'];

    return {
      ...data,
      name: this.name ?? key,
      type: this.type,
      autocomplete: autocomplete && true,
      choices: choices?.map((choice) => this.#writeChoice(choice)),
    };
  }

  async '~autocomplete'(interaction: AutocompleteInteraction, typed: string) {
    const choices = (await this['~data'].autocomplete?.(interaction, typed)) ?? [];
    // Discord turns away more than this
    await interaction.respond(choices.slice(0, 25).map((choice) => this.#writeChoice(choice)));
  }

  #writeChoice(choice: BaseOption.Choice<string | number>) {
    return typeof choice === 'object' ? choice : { name: String(choice), value: choice };
  }
}
