import type { Channel, ComponentInteraction, Payload } from 'atsomeone';
import {
  type APISelectMenuComponent,
  type ChannelType,
  ComponentType,
  type SelectMenuDefaultValueType,
} from 'discord-api-types/v10';
import { SelectMenu } from './select-menu.js';

export namespace ChannelSelect {
  /** What `run` is given, for a menu to say with its own class. */
  export type Interaction<Self extends ChannelSelect> = SelectMenu.Interaction<Self>;

  /** The state `run` is given, for a menu to say with its own class. */
  export type State<Self extends ChannelSelect> = SelectMenu.State<Self>;
}

/** A menu of channels, giving `run` the channels picked. */
export abstract class ChannelSelect extends SelectMenu<
  Channel,
  SelectMenu.FilledOptions<SelectMenuDefaultValueType.Channel>
> {
  readonly type = ComponentType.ChannelSelect;

  /** Which types of channel to offer. Any type, unless given. */
  readonly channelTypes: readonly ChannelType[] | undefined;

  '~values'({ values, resolved }: ComponentInteraction) {
    return values.map((id) => resolved.channel(id)).filter((channel) => channel !== undefined);
  }

  override '~write'(
    customId: string,
    options: SelectMenu.FilledOptions<SelectMenuDefaultValueType.Channel>,
  ) {
    return {
      ...super['~write'](customId, options),
      channelTypes: this.channelTypes,
    } as Payload.Body<APISelectMenuComponent>;
  }
}
