import type { ComponentInteraction, PartialChannel, Payload } from 'bitzer';
import {
  type APISelectMenuComponent,
  type ChannelType,
  ComponentType,
  type SelectMenuDefaultValueType,
} from 'discord-api-types/v10';
import { SelectMenu } from './select-menu.js';

export namespace ChannelSelect {
  export type Interaction<S extends ChannelSelect> = SelectMenu.Interaction<S>;
  export type State<S extends ChannelSelect> = SelectMenu.State<S>;
}

export abstract class ChannelSelect extends SelectMenu<
  PartialChannel,
  SelectMenu.FilledOptions<SelectMenuDefaultValueType.Channel>
> {
  readonly type = ComponentType.ChannelSelect;
  // Any type, unless given
  readonly channelTypes: readonly ChannelType[] | undefined;

  protected '~values'({ values, resolved }: ComponentInteraction) {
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
