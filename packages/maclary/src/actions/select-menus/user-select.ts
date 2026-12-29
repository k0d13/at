import type { ComponentInteraction, User } from 'bitzer';
import { ComponentType, type SelectMenuDefaultValueType } from 'discord-api-types/v10';
import { SelectMenu } from './select-menu.js';

export namespace UserSelect {
  export type Interaction<Self extends UserSelect> = SelectMenu.Interaction<Self>;
  export type State<Self extends UserSelect> = SelectMenu.State<Self>;
}

export abstract class UserSelect extends SelectMenu<
  User,
  SelectMenu.FilledOptions<SelectMenuDefaultValueType.User>
> {
  readonly type = ComponentType.UserSelect;

  '~values'({ values, resolved }: ComponentInteraction) {
    return values.map((id) => resolved.user(id)).filter((user) => user !== undefined);
  }
}
