import type { ModalSubmitInteraction, PartialRole, Role } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** Returns the roles selected in the modal. */
export class RoleSelectField extends BaseField<
  ComponentType.RoleSelect,
  BaseField.ResourceData<ComponentType.RoleSelect, Role.Resolvable>
> {
  readonly type = ComponentType.RoleSelect;

  '~read'(
    value: ModalSubmitInteraction.Value,
    { resolved }: ModalSubmitInteraction,
  ): PartialRole[] {
    const ids = (value ?? []) as string[];
    return ids.map((id) => resolved.role(id)).filter((role) => role !== undefined);
  }
}
