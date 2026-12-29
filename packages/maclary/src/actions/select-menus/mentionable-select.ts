import type { ComponentInteraction, PartialRole, User } from 'bitzer';
import { ComponentType, type SelectMenuDefaultValueType } from 'discord-api-types/v10';
import { SelectMenu } from './select-menu.js';

export namespace MentionableSelect {
  export type Interaction<Self extends MentionableSelect> = SelectMenu.Interaction<Self>;
  export type State<Self extends MentionableSelect> = SelectMenu.State<Self>;
}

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
