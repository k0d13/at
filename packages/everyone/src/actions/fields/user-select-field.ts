import type { ModalSubmitInteraction, User } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** Returns the users selected in the modal. */
export class UserSelectField extends BaseField<
  ComponentType.UserSelect,
  BaseField.ResourceData<ComponentType.UserSelect, User.Resolvable>
> {
  readonly type = ComponentType.UserSelect;

  '~read'(value: ModalSubmitInteraction.Value, { resolved }: ModalSubmitInteraction): User[] {
    const ids = (value ?? []) as string[];
    return ids.map((id) => resolved.user(id)).filter((user) => user !== undefined);
  }
}
