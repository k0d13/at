import type { ComponentInteraction, PartialRole, User } from 'atsomeone';
import { ComponentType, type SelectMenuDefaultValueType } from 'discord-api-types/v10';
import { SelectMenu } from './select-menu.js';

export namespace MentionableSelect {
  /** What `run` is given, for a menu to say with its own class. */
  export type Interaction<Self extends MentionableSelect> = SelectMenu.Interaction<Self>;

  /** The state `run` is given, for a menu to say with its own class. */
  export type State<Self extends MentionableSelect> = SelectMenu.State<Self>;
}

/** A menu of users and roles, giving `run` the ones picked. */
export abstract class MentionableSelect extends SelectMenu<
  User | PartialRole,
  SelectMenu.FilledOptions<SelectMenuDefaultValueType.User | SelectMenuDefaultValueType.Role>
> {
  readonly type = ComponentType.MentionableSelect;

  '~values'({ values, resolved }: ComponentInteraction) {
    return values
      .map((id) => resolved.user(id) ?? resolved.role(id))
      .filter((mentionable) => mentionable !== undefined);
  }
}
