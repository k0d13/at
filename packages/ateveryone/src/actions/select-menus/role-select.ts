import type { ComponentInteraction, PartialRole } from 'atsomeone';
import { ComponentType, type SelectMenuDefaultValueType } from 'discord-api-types/v10';
import { SelectMenu } from './select-menu.js';

export namespace RoleSelect {
  /** What `run` is given, for a menu to say with its own class. */
  export type Interaction<Self extends RoleSelect> = SelectMenu.Interaction<Self>;

  /** The state `run` is given, for a menu to say with its own class. */
  export type State<Self extends RoleSelect> = SelectMenu.State<Self>;
}

/** A menu of roles, giving `run` the roles picked. */
export abstract class RoleSelect extends SelectMenu<
  PartialRole,
  SelectMenu.FilledOptions<SelectMenuDefaultValueType.Role>
> {
  readonly type = ComponentType.RoleSelect;

  '~values'({ values, resolved }: ComponentInteraction) {
    return values.map((id) => resolved.role(id)).filter((role) => role !== undefined);
  }
}
