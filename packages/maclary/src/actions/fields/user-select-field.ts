import type { ModalInteraction, User } from 'bitzer';
import { ComponentType } from 'discord-api-types/v10';
import { Field } from './field.js';

export class UserSelectField extends Field<
  ComponentType.UserSelect,
  Field.Data<ComponentType.UserSelect>
> {
  readonly type = ComponentType.UserSelect;

  '~read'(value: ModalInteraction.Value, { resolved }: ModalInteraction): User[] {
    const ids = (value ?? []) as string[];
    return ids.map((id) => resolved.user(id)).filter((user) => user !== undefined);
  }
}
