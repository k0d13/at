import type { PartialRole, User } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { ListField } from './list-field.js';

/** Returns the users and roles selected in the modal. */
export class MentionableSelectField extends ListField<
  ComponentType.MentionableSelect,
  User | PartialRole
> {
  readonly type = ComponentType.MentionableSelect;
}
