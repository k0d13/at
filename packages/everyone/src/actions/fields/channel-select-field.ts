import type { Channel } from 'atsomeone';
import { type ChannelType, ComponentType } from 'discord-api-types/v10';
import type { BaseField } from './base-field.js';
import { ListField } from './list-field.js';

/** Returns the channels selected in the modal, limited to `channelTypes` if set. */
export class ChannelSelectField<const Type extends ChannelType = ChannelType> extends ListField<
  ComponentType.ChannelSelect,
  Channel.Of<Type>,
  BaseField.ResourceData<ComponentType.ChannelSelect, Channel.Resolvable> & {
    channelTypes?: readonly Type[];
  }
> {
  readonly type = ComponentType.ChannelSelect;
}
