import type { Channel, ModalInteraction } from 'bitzer';
import { ComponentType } from 'discord-api-types/v10';
import { Field } from './field.js';

export class ChannelSelectField extends Field<
  ComponentType.ChannelSelect,
  Field.Data<ComponentType.ChannelSelect>
> {
  readonly type = ComponentType.ChannelSelect;

  '~read'(value: ModalInteraction.Value, { resolved }: ModalInteraction): Channel[] {
    const ids = (value ?? []) as string[];
    return ids.map((id) => resolved.channel(id)).filter((channel) => channel !== undefined);
  }
}
