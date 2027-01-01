import type { PartialRole, Role } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import type { BaseField } from './base-field.js';
import { ListField } from './list-field.js';

/** Returns the roles selected in the modal. */
export class RoleSelectField extends ListField<
  ComponentType.RoleSelect,
  PartialRole,
  BaseField.ResourceData<ComponentType.RoleSelect, Role.Resolvable>
> {
  readonly type = ComponentType.RoleSelect;
}
