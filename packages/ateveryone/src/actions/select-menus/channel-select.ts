import type { Channel, ComponentInteraction, Payload } from 'atsomeone';
import {
  type APISelectMenuComponent,
  type ChannelType,
  ComponentType,
  type SelectMenuDefaultValueType,
} from 'discord-api-types/v10';
import { SelectMenu } from './select-menu.js';

export namespace ChannelSelect {
  /** Interaction passed to `run`, including properties guaranteed by middleware. */
  export type Interaction<Self extends ChannelSelect> = SelectMenu.Interaction<Self>;

  /** State passed to `run`, inferred from the action's `state` declaration. */
  export type State<Self extends ChannelSelect> = SelectMenu.State<Self>;
}

/** Passes the selected channels to `run`. */
export abstract class ChannelSelect extends SelectMenu<
  Channel,
  SelectMenu.FilledOptions<SelectMenuDefaultValueType.Channel>
> {
  readonly type = ComponentType.ChannelSelect;

  /** Allowed channel types. Omit to allow all types. */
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
