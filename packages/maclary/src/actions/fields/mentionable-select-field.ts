import type { ModalInteraction, PartialRole, User } from 'bitzer';
import { ComponentType } from 'discord-api-types/v10';
import { Field } from './field.js';

export class MentionableSelectField extends Field<
  ComponentType.MentionableSelect,
  Field.Data<ComponentType.MentionableSelect>
> {
  readonly type = ComponentType.MentionableSelect;

  '~read'(value: ModalInteraction.Value, { resolved }: ModalInteraction): (User | PartialRole)[] {
    const ids = (value ?? []) as string[];
    return ids
      .map((id) => resolved.user(id) ?? resolved.role(id))
      .filter((mentionable) => mentionable !== undefined);
  }
}
