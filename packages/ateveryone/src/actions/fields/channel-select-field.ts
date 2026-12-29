import type { Channel, ModalInteraction } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** A menu of channels in a modal, giving the channels picked. */
export class ChannelSelectField extends BaseField<
  ComponentType.ChannelSelect,
  BaseField.Data<ComponentType.ChannelSelect>
> {
  readonly type = ComponentType.ChannelSelect;

  '~read'(value: ModalInteraction.Value, { resolved }: ModalInteraction): Channel[] {
    const ids = (value ?? []) as string[];
    return ids.map((id) => resolved.channel(id)).filter((channel) => channel !== undefined);
  }
}
