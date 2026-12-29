import type { ModalInteraction, User } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** A menu of users in a modal, giving the users picked. */
export class UserSelectField extends BaseField<
  ComponentType.UserSelect,
  BaseField.Data<ComponentType.UserSelect>
> {
  readonly type = ComponentType.UserSelect;

  '~read'(value: ModalInteraction.Value, { resolved }: ModalInteraction): User[] {
    const ids = (value ?? []) as string[];
    return ids.map((id) => resolved.user(id)).filter((user) => user !== undefined);
  }
}
