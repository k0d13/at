import type { ComponentInteraction, PartialRole } from 'bitzer';
import { ComponentType, type SelectMenuDefaultValueType } from 'discord-api-types/v10';
import { SelectMenu } from './select-menu.js';

export namespace RoleSelect {
  export type Interaction<Self extends RoleSelect> = SelectMenu.Interaction<Self>;
  export type State<Self extends RoleSelect> = SelectMenu.State<Self>;
}

export abstract class RoleSelect extends SelectMenu<
  PartialRole,
  SelectMenu.FilledOptions<SelectMenuDefaultValueType.Role>
> {
  readonly type = ComponentType.RoleSelect;

  '~values'({ values, resolved }: ComponentInteraction) {
    return values.map((id) => resolved.role(id)).filter((role) => role !== undefined);
  }
}
