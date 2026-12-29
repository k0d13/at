import type { ModalInteraction, PartialRole, User } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** A menu of users and roles in a modal, giving the ones picked. */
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
