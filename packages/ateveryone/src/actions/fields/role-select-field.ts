import type { ModalInteraction, PartialRole } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** A menu of roles in a modal, giving the roles picked. */
export class RoleSelectField extends BaseField<
  ComponentType.RoleSelect,
  BaseField.Data<ComponentType.RoleSelect>
> {
  readonly type = ComponentType.RoleSelect;

  '~read'(value: ModalInteraction.Value, { resolved }: ModalInteraction): PartialRole[] {
    const ids = (value ?? []) as string[];
    return ids.map((id) => resolved.role(id)).filter((role) => role !== undefined);
  }
}
