import type { ComponentInteraction, PartialRole } from 'bitzer';
import { ComponentType, type SelectMenuDefaultValueType } from 'discord-api-types/v10';
import { SelectMenu } from './select-menu.js';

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
