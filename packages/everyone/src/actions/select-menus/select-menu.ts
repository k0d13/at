import type { MessageComponentInteraction, Payload } from 'atsomeone';
import type {
  APISelectMenuComponent,
  APISelectMenuDefaultValue,
  SelectMenuDefaultValueType,
} from 'discord-api-types/v10';
import { BaseAction } from '../base-action.js';
import type { Choice } from '../choice.js';
import { Selected } from '../selected.js';

export namespace SelectMenu {
  /** Interaction passed to `run`, including properties guaranteed by middleware. */
  export type Interaction<Self extends SelectMenu> = MessageComponentInteraction &
    BaseAction.Proof<Self>;

  /** State passed to `run`, inferred from the action's `state` declaration. */
  export type State<Self extends SelectMenu> = BaseAction.State<Self>;

  /** Overrides for one select menu. */
  export interface Options {
    /** Placeholder text displayed before selection. */
    placeholder?: string;
    /** Minimum number of selections. */
    minValues?: number;
    /** Maximum number of selections. */
    maxValues?: number;
    /** Displays the menu without accepting selections. */
    disabled?: boolean;
  }

  /** Overrides for a string select menu, including custom choices. */
  export interface StringOptions extends Options {
    /** Choices for this menu, replacing the class defaults. */
    choices?: readonly Choice.Data[];
    /** Values of the initially selected choices, replacing any `default` set on them. */
    selected?: Selected.Some<string>;
  }

  /** Overrides accepted by `with`. Custom choices must have values from the class's own list. */
  export type OptionsFor<Self extends SelectMenu> = Self[' options'] &
    (Self extends { choices: infer Choices extends readonly Choice.Data[] }
      ? {
          choices?: readonly Choice.Data<Choice.Value<Choices>>[];
          selected?: Selected.Some<Choice.Value<Choices>>;
        }
      : {});

  /** Overrides for a menu whose available options Discord supplies. */
  export interface FilledOptions<Type extends SelectMenuDefaultValueType> extends Options {
    /** Initially selected entries, each with its type. */
    defaultValues?: readonly APISelectMenuDefaultValue<Type>[];
  }

  /** Overrides for a menu that lists one kind of resource. */
  export interface ResourceOptions<
    Type extends SelectMenuDefaultValueType,
    Resolvable extends Selected.Resolvable,
  > extends FilledOptions<Type> {
    /** Initially selected entries, as objects or IDs. Replaces `defaultValues`. */
    selected?: Selected.Some<Resolvable>;
  }
}

/**
 * Base class for select menus. Extend a concrete type such as `StringSelect` or `UserSelect` to
 * handle selections.
 */
export abstract class SelectMenu<
  Value = unknown,
  Options extends SelectMenu.Options = SelectMenu.Options,
> extends BaseAction {
  // Carries the option type for `with` without adding a runtime field
  declare readonly ' options': Options;
  abstract readonly type: APISelectMenuComponent['type'];

  /** Placeholder text shown before selection. Limited to 150 characters. */
  readonly placeholder: string | undefined;

  /** Minimum number of selections, from 0 to 25. Defaults to 1. */
  readonly minValues: number | undefined;

  /** Maximum number of selections, up to 25. Defaults to 1. */
  readonly maxValues: number | undefined;

  /**
   * Creates a select menu with state and optional display overrides.
   *
   * @throws If the custom ID exceeds 100 characters.
   */
  static with<Self extends SelectMenu>(
    this: new () => Self,
    ...[state, options]: BaseAction.With<Self, SelectMenu.OptionsFor<Self>>
  ): BaseAction.Sent<Extract<APISelectMenuComponent, { type: Self['type'] }>> {
    const menu = new this();
    const data = menu[' write'](menu[' customId'](state), options ?? {});
    return menu[' send'](data as Payload.Write<any>);
  }

  /** Handles the selected values and the state encoded in the menu. */
  abstract run(
    interaction: MessageComponentInteraction,
    values: Value[],
    state: Record<string, unknown>,
  ): unknown;

  async ' handle'(interaction: MessageComponentInteraction) {
    const state = this[' state'](interaction.customId);
    const values = Selected[' read'](this.type, interaction.values, interaction.resolved);
    await this.run(interaction, values as Value[], state);
  }

  ' write'(customId: string, options: Options) {
    const { type, placeholder, minValues, maxValues } = this;
    const { selected, ...rest } = options as Options & {
      selected?: Selected.Some<Selected.Resolvable>;
    };

    return {
      type,
      placeholder,
      minValues,
      maxValues,
      ...rest,
      ...(selected !== undefined && { defaultValues: Selected[' write'](type, selected) }),
      customId,
    } as Payload.Body<APISelectMenuComponent>;
  }
}
