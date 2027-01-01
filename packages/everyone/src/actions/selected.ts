import type { Resolved } from 'atsomeone';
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

/** Converts selected entries to and from Discord's payload format. */
export class Selected extends null {
  static '~write'(component: ComponentType, selected: Selected.Some<Selected.Resolvable>) {
    return [selected].flat().map((entry) => ({
      id: typeof entry === 'string' ? entry : entry.id,
      type: types[component],
    })) as APISelectMenuDefaultValue<SelectMenuDefaultValueType>[];
  }

  // Leaves out anything Discord did not resolve
  static '~read'(component: ComponentType, values: readonly string[], resolved: Resolved) {
    return values
      .map((value) => this.#resolve(component, value, resolved))
      .filter((entry) => entry !== undefined);
  }

  static #resolve(component: ComponentType, value: string, resolved: Resolved) {
    switch (component) {
      case ComponentType.UserSelect:
        return resolved.user(value);
      case ComponentType.RoleSelect:
        return resolved.role(value);
      case ComponentType.MentionableSelect:
        return resolved.user(value) ?? resolved.role(value);
      case ComponentType.ChannelSelect:
        return resolved.channel(value);
      case ComponentType.FileUpload:
        return resolved.attachment(value);
      // The value of a choice
      default:
        return value;
    }
  }
}
