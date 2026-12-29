import type { ComponentInteraction, PartialRole, User } from 'bitzer';
import { ComponentType, type SelectMenuDefaultValueType } from 'discord-api-types/v10';
import { SelectMenu } from './select-menu.js';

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
