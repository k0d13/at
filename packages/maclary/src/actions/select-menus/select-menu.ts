import type { ComponentInteraction, Payload } from 'bitzer';
import type {
  APISelectMenuComponent,
  APISelectMenuDefaultValue,
  SelectMenuDefaultValueType,
} from 'discord-api-types/v10';
import { Action } from '../action.js';
import type { Choice } from '../choice.js';

export namespace SelectMenu {
  // What run is given, for a menu to say with its own class
  export type Interaction<S extends SelectMenu> = ComponentInteraction & Action.Proof<S>;
  export type State<S extends SelectMenu> = Action.State<S>;

  export interface Options {
    placeholder?: string;
    minValues?: number;
    maxValues?: number;
    disabled?: boolean;
  }
  export interface StringOptions extends Options {
    choices?: readonly Choice.Data[];
  }
  // The rest are filled in by Discord, apart from what starts off picked
  export interface FilledOptions<T extends SelectMenuDefaultValueType> extends Options {
    defaultValues?: readonly APISelectMenuDefaultValue<T>[];
  }
}

export abstract class SelectMenu<
  V = unknown,
  O extends SelectMenu.Options = SelectMenu.Options,
> extends Action {
  // Only a type, for with
  declare readonly '~options': O;
  abstract readonly type: APISelectMenuComponent['type'];
  readonly placeholder: string | undefined;
  readonly minValues: number | undefined;
  readonly maxValues: number | undefined;

  // This menu for a message. The options are for when one differs from the rest
  static with<S extends SelectMenu>(
    this: new () => S,
    ...[state, options]: Action.With<S, S['~options']>
  ): Action.Sent<Extract<APISelectMenuComponent, { type: S['type'] }>> {
    const menu = new this();
    const data = menu['~write'](menu['~customId'](state), options ?? {});
    return menu['~send'](data as Payload.Write<any>);
  }

  abstract run(
    interaction: ComponentInteraction,
    values: V[],
    state: Record<string, unknown>,
  ): unknown;

  async '~handle'(interaction: ComponentInteraction) {
    const state = this['~state'](interaction.customId);
    await this.run(interaction, this['~values'](interaction), state);
  }

  protected abstract '~values'(interaction: ComponentInteraction): V[];

  '~write'(customId: string, options: O) {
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
