import type { MessageComponentInteraction, PartialRole, User } from 'atsomeone';
import { ComponentType, type SelectMenuDefaultValueType } from 'discord-api-types/v10';
import { SelectMenu } from './select-menu.js';

export namespace MentionableSelect {
  /** Interaction passed to `run`, including properties guaranteed by middleware. */
  export type Interaction<Self extends MentionableSelect> = SelectMenu.Interaction<Self>;

  /** State passed to `run`, inferred from the action's `state` declaration. */
  export type State<Self extends MentionableSelect> = SelectMenu.State<Self>;
}

/** Passes the selected users and roles to `run`. */
export abstract class MentionableSelect extends SelectMenu<
  User | PartialRole,
  SelectMenu.FilledOptions<SelectMenuDefaultValueType.User | SelectMenuDefaultValueType.Role>
> {
  readonly type = ComponentType.MentionableSelect;

  '~values'({ values, resolved }: MessageComponentInteraction) {
    return values
      .map((id) => resolved.user(id) ?? resolved.role(id))
      .filter((mentionable) => mentionable !== undefined);
  }
}
