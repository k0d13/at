import type { ComponentInteraction, PartialChannel, PartialRole, Payload, User } from 'bitzer';
import {
  type APISelectMenuComponent,
  type APISelectMenuDefaultValue,
  type ChannelType,
  ComponentType,
  type SelectMenuDefaultValueType,
} from 'discord-api-types/v10';
import { Action } from './action.js';
import { Choice } from './choice.js';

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

export namespace StringSelect {
  export type Interaction<S extends StringSelect> = SelectMenu.Interaction<S>;
  export type State<S extends StringSelect> = SelectMenu.State<S>;
}

export abstract class StringSelect extends SelectMenu<string, SelectMenu.StringOptions> {
  readonly type = ComponentType.StringSelect;
  abstract readonly choices: readonly Choice.Data[];

  protected '~values'({ values }: ComponentInteraction) {
    return values;
  }

  override '~write'(
    customId: string,
    { choices = this.choices, ...options }: SelectMenu.StringOptions,
  ) {
    return {
      ...super['~write'](customId, options),
      options: choices.map((choice) => Choice.write(choice)),
    } as Payload.Body<APISelectMenuComponent>;
  }
}

export namespace UserSelect {
  export type Interaction<S extends UserSelect> = SelectMenu.Interaction<S>;
  export type State<S extends UserSelect> = SelectMenu.State<S>;
}

export abstract class UserSelect extends SelectMenu<
  User,
  SelectMenu.FilledOptions<SelectMenuDefaultValueType.User>
> {
  readonly type = ComponentType.UserSelect;

  protected '~values'({ values, resolved }: ComponentInteraction) {
    return values.map((id) => resolved.user(id)).filter((user) => user !== undefined);
  }
}

export namespace RoleSelect {
  export type Interaction<S extends RoleSelect> = SelectMenu.Interaction<S>;
  export type State<S extends RoleSelect> = SelectMenu.State<S>;
}

export abstract class RoleSelect extends SelectMenu<
  PartialRole,
  SelectMenu.FilledOptions<SelectMenuDefaultValueType.Role>
> {
  readonly type = ComponentType.RoleSelect;

  protected '~values'({ values, resolved }: ComponentInteraction) {
    return values.map((id) => resolved.role(id)).filter((role) => role !== undefined);
  }
}

export namespace MentionableSelect {
  export type Interaction<S extends MentionableSelect> = SelectMenu.Interaction<S>;
  export type State<S extends MentionableSelect> = SelectMenu.State<S>;
}

export abstract class MentionableSelect extends SelectMenu<
  User | PartialRole,
  SelectMenu.FilledOptions<SelectMenuDefaultValueType.User | SelectMenuDefaultValueType.Role>
> {
  readonly type = ComponentType.MentionableSelect;

  protected '~values'({ values, resolved }: ComponentInteraction) {
    return values
      .map((id) => resolved.user(id) ?? resolved.role(id))
      .filter((mentionable) => mentionable !== undefined);
  }
}

export namespace ChannelSelect {
  export type Interaction<S extends ChannelSelect> = SelectMenu.Interaction<S>;
  export type State<S extends ChannelSelect> = SelectMenu.State<S>;
}

export abstract class ChannelSelect extends SelectMenu<
  PartialChannel,
  SelectMenu.FilledOptions<SelectMenuDefaultValueType.Channel>
> {
  readonly type = ComponentType.ChannelSelect;
  // Any type, unless given
  readonly channelTypes: readonly ChannelType[] | undefined;

  protected '~values'({ values, resolved }: ComponentInteraction) {
    return values.map((id) => resolved.channel(id)).filter((channel) => channel !== undefined);
  }

  override '~write'(
    customId: string,
    options: SelectMenu.FilledOptions<SelectMenuDefaultValueType.Channel>,
  ) {
    return {
      ...super['~write'](customId, options),
      channelTypes: this.channelTypes,
    } as Payload.Body<APISelectMenuComponent>;
  }
}
