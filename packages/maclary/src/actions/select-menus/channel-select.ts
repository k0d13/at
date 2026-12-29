import type { Channel, ComponentInteraction, Payload } from 'bitzer';
import {
  type APISelectMenuComponent,
  type ChannelType,
  ComponentType,
  type SelectMenuDefaultValueType,
} from 'discord-api-types/v10';
import { SelectMenu } from './select-menu.js';

export namespace ChannelSelect {
  export type Interaction<Self extends ChannelSelect> = SelectMenu.Interaction<Self>;
  export type State<Self extends ChannelSelect> = SelectMenu.State<Self>;
}

export abstract class ChannelSelect extends SelectMenu<
  Channel,
  SelectMenu.FilledOptions<SelectMenuDefaultValueType.Channel>
> {
  readonly type = ComponentType.ChannelSelect;
  // Any type, unless given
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
