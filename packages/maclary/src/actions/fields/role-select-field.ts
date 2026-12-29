import type { ModalInteraction, PartialRole } from 'bitzer';
import { ComponentType } from 'discord-api-types/v10';
import { Field } from './field.js';

export class RoleSelectField extends Field<
  ComponentType.RoleSelect,
  Field.Data<ComponentType.RoleSelect>
> {
  readonly type = ComponentType.RoleSelect;

  '~read'(value: ModalInteraction.Value, { resolved }: ModalInteraction): PartialRole[] {
    const ids = (value ?? []) as string[];
    return ids.map((id) => resolved.role(id)).filter((role) => role !== undefined);
  }
}
