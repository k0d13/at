import {
  type APISelectMenuDefaultValue,
  ComponentType,
  SelectMenuDefaultValueType,
} from 'discord-api-types/v10';

export namespace Selected {
  /** One value or a list of them. */
  export type Some<Value> = Value | readonly Value[];

  /** An ID or an object with one. */
  export type Resolvable = string | { readonly id: string };
}

const types: Partial<Record<ComponentType, SelectMenuDefaultValueType>> = {
  [ComponentType.UserSelect]: SelectMenuDefaultValueType.User,
  [ComponentType.RoleSelect]: SelectMenuDefaultValueType.Role,
  [ComponentType.ChannelSelect]: SelectMenuDefaultValueType.Channel,
};

/** Converts initially selected entries to Discord's payload format. */
export class Selected extends null {
  static '~list'<Value>(selected: Selected.Some<Value>): readonly Value[] {
    return Array.isArray(selected) ? selected : [selected as Value];
  }

  static '~write'(component: ComponentType, selected: Selected.Some<Selected.Resolvable>) {
    return this['~list'](selected).map((entry) => ({
      id: typeof entry === 'string' ? entry : entry.id,
      type: types[component],
    })) as APISelectMenuDefaultValue<SelectMenuDefaultValueType>[];
  }
}
