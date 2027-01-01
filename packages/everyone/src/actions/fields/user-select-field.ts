import type { User } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import type { BaseField } from './base-field.js';
import { ListField } from './list-field.js';

/** Returns the users selected in the modal. */
export class UserSelectField extends ListField<
  ComponentType.UserSelect,
  User,
  BaseField.ResourceData<ComponentType.UserSelect, User.Resolvable>
> {
  readonly type = ComponentType.UserSelect;
}
