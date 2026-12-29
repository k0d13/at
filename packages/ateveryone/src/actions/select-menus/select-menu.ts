import type { ComponentInteraction, Payload } from 'atsomeone';
import type {
  APISelectMenuComponent,
  APISelectMenuDefaultValue,
  SelectMenuDefaultValueType,
} from 'discord-api-types/v10';
import { BaseAction } from '../base-action.js';
import type { Choice } from '../choice.js';

export namespace SelectMenu {
  /** What `run` is given, for a menu to say with its own class. */
  export type Interaction<Self extends SelectMenu> = ComponentInteraction & BaseAction.Proof<Self>;

  /** The state `run` is given, for a menu to say with its own class. */
  export type State<Self extends SelectMenu> = BaseAction.State<Self>;

  /** What `with` can change about one menu. */
  export interface Options {
    /** Text shown while nothing is picked */
    placeholder?: string;
    /** Fewest that have to be picked */
    minValues?: number;
    /** Most that can be picked */
    maxValues?: number;
    /** Show the menu, but stop it from being used */
    disabled?: boolean;
  }

  /** What `with` can change about one string select. */
  export interface StringOptions extends Options {
    /** Choices to show instead of those of the class */
    choices?: readonly Choice.Data[];
  }

  /** What `with` can change about a menu that Discord fills in, apart from which choices it has. */
  export interface FilledOptions<Type extends SelectMenuDefaultValueType> extends Options {
    /** What starts off picked */
    defaultValues?: readonly APISelectMenuDefaultValue<Type>[];
  }
}

/**
 * A menu that runs code with what was picked. Extend the class for the kind of menu, such as
 * `StringSelect` or `UserSelect`.
 */
export abstract class SelectMenu<
  Value = unknown,
  Options extends SelectMenu.Options = SelectMenu.Options,
> extends BaseAction {
  // Only a type, for with
  declare readonly '~options': Options;
  abstract readonly type: APISelectMenuComponent['type'];

  /** Shown while nothing is picked, at most 150 characters. */
  readonly placeholder: string | undefined;

  /** Fewest that have to be picked, from 0 to 25. Discord takes 1 if unset. */
  readonly minValues: number | undefined;

  /** Most that can be picked, at most 25. Discord takes 1 if unset. */
  readonly maxValues: number | undefined;

  /**
   * This menu for a message. The options are for when one differs from the rest.
   *
   * @throws If the custom id would be over 100 characters
   */
  static with<Self extends SelectMenu>(
    this: new () => Self,
    ...[state, options]: BaseAction.With<Self, Self['~options']>
  ): BaseAction.Sent<Extract<APISelectMenuComponent, { type: Self['type'] }>> {
    const menu = new this();
    const data = menu['~write'](menu['~customId'](state), options ?? {});
    return menu['~send'](data as Payload.Write<any>);
  }

  /** Answer a pick, with what was picked and the state the menu was sent with. */
  abstract run(
    interaction: ComponentInteraction,
    values: Value[],
    state: Record<string, unknown>,
  ): unknown;

  async '~handle'(interaction: ComponentInteraction) {
    const state = this['~state'](interaction.customId);
    await this.run(interaction, this['~values'](interaction), state);
  }

  abstract '~values'(interaction: ComponentInteraction): Value[];

  '~write'(customId: string, options: Options) {
    const { type, placeholder, minValues, maxValues } = this;

    return {
      type,
      placeholder,
      minValues,
      maxValues,
      ...options,
      customId,
    } as Payload.Body<APISelectMenuComponent>;
  }
}
