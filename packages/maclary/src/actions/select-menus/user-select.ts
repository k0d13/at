import type { ComponentInteraction, User } from 'bitzer';
import { ComponentType, type SelectMenuDefaultValueType } from 'discord-api-types/v10';
import { SelectMenu } from './select-menu.js';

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
