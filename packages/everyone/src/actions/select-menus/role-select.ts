import type { MessageComponentInteraction, PartialRole, Role } from 'atsomeone';
import { ComponentType, type SelectMenuDefaultValueType } from 'discord-api-types/v10';
import { SelectMenu } from './select-menu.js';

export namespace RoleSelect {
  /** Interaction passed to `run`, including properties guaranteed by middleware. */
  export type Interaction<Self extends RoleSelect> = SelectMenu.Interaction<Self>;

  /** State passed to `run`, inferred from the action's `state` declaration. */
  export type State<Self extends RoleSelect> = SelectMenu.State<Self>;
}

/** Passes the selected roles to `run`. */
export abstract class RoleSelect extends SelectMenu<
  PartialRole,
  SelectMenu.ResourceOptions<SelectMenuDefaultValueType.Role, Role.Resolvable>
> {
  readonly type = ComponentType.RoleSelect;

  '~values'({ values, resolved }: MessageComponentInteraction) {
    return values.map((id) => resolved.role(id)).filter((role) => role !== undefined);
  }
}
