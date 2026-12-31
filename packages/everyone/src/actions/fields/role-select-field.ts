import type { ModalInteraction, PartialRole } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** Returns the roles selected in the modal. */
export class RoleSelectField extends BaseField<ComponentType.RoleSelect> {
  readonly type = ComponentType.RoleSelect;

  '~read'(value: ModalInteraction.Value, { resolved }: ModalInteraction): PartialRole[] {
    const ids = (value ?? []) as string[];
    return ids.map((id) => resolved.role(id)).filter((role) => role !== undefined);
  }
}
