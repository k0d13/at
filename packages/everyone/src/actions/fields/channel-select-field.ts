import type { Channel, ModalSubmitInteraction } from 'atsomeone';
import { type ChannelType, ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** Returns the channels selected in the modal, limited to `channelTypes` if set. */
export class ChannelSelectField<const Type extends ChannelType = ChannelType> extends BaseField<
  ComponentType.ChannelSelect,
  BaseField.ResourceData<ComponentType.ChannelSelect, Channel.Resolvable> & {
    channelTypes?: readonly Type[];
  }
> {
  readonly type = ComponentType.ChannelSelect;

  '~read'(
    value: ModalSubmitInteraction.Value,
    { resolved }: ModalSubmitInteraction,
  ): Channel.Of<Type>[] {
    const ids = (value ?? []) as string[];
    return ids
      .map((id) => resolved.channel(id) as Channel.Of<Type> | undefined)
      .filter((channel) => channel !== undefined);
  }
}
