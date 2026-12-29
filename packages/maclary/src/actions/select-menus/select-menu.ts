import type { ComponentInteraction, Payload } from 'bitzer';
import type {
  APISelectMenuComponent,
  APISelectMenuDefaultValue,
  SelectMenuDefaultValueType,
} from 'discord-api-types/v10';
import { BaseAction } from '../base-action.js';
import type { Choice } from '../choice.js';

export namespace SelectMenu {
  // What run is given, for a menu to say with its own class
  export type Interaction<Self extends SelectMenu> = ComponentInteraction & BaseAction.Proof<Self>;
  export type State<Self extends SelectMenu> = BaseAction.State<Self>;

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
  export interface FilledOptions<Type extends SelectMenuDefaultValueType> extends Options {
    defaultValues?: readonly APISelectMenuDefaultValue<Type>[];
  }
}

export abstract class SelectMenu<
  Value = unknown,
  Options extends SelectMenu.Options = SelectMenu.Options,
> extends BaseAction {
  // Only a type, for with
  declare readonly '~options': Options;
  abstract readonly type: APISelectMenuComponent['type'];
  readonly placeholder: string | undefined;
  readonly minValues: number | undefined;
  readonly maxValues: number | undefined;

  // This menu for a message. The options are for when one differs from the rest
  static with<Self extends SelectMenu>(
    this: new () => Self,
    ...[state, options]: BaseAction.With<Self, Self['~options']>
  ): BaseAction.Sent<Extract<APISelectMenuComponent, { type: Self['type'] }>> {
    const menu = new this();
    const data = menu['~write'](menu['~customId'](state), options ?? {});
    return menu['~send'](data as Payload.Write<any>);
  }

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
