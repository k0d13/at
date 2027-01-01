import type { ModalSubmitInteraction, PartialRole, User } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** Returns the users and roles selected in the modal. */
export class MentionableSelectField extends BaseField<ComponentType.MentionableSelect> {
  readonly type = ComponentType.MentionableSelect;

  '~read'(
    value: ModalSubmitInteraction.Value,
    { resolved }: ModalSubmitInteraction,
  ): (User | PartialRole)[] {
    const ids = (value ?? []) as string[];
    return ids
      .map((id) => resolved.user(id) ?? resolved.role(id))
      .filter((mentionable) => mentionable !== undefined);
  }
}
