import type { ModalInteraction, PartialRole, User } from 'bitzer';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

export class MentionableSelectField extends BaseField<
  ComponentType.MentionableSelect,
  BaseField.Data<ComponentType.MentionableSelect>
> {
  readonly type = ComponentType.MentionableSelect;

  '~read'(value: ModalInteraction.Value, { resolved }: ModalInteraction): (User | PartialRole)[] {
    const ids = (value ?? []) as string[];
    return ids
      .map((id) => resolved.user(id) ?? resolved.role(id))
      .filter((mentionable) => mentionable !== undefined);
  }
}
