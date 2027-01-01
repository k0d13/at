import type { Channel, MessageComponentInteraction, Payload } from 'atsomeone';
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

  /** Channels passed to `run`, narrowed by `channelTypes` when declared `as const`. */
  export type Values<Self extends ChannelSelect> = Channel.Of<
    NonNullable<Self['channelTypes']>[number]
  >[];
}

/** Passes the selected channels to `run`. */
export abstract class ChannelSelect extends SelectMenu<
  Channel,
  SelectMenu.ResourceOptions<SelectMenuDefaultValueType.Channel, Channel.Resolvable>
> {
  readonly type = ComponentType.ChannelSelect;

  /**
   * Allowed channel types. Omit to allow all types. Add `as const` for `ChannelSelect.Values` to
   * narrow the channels.
   */
  readonly channelTypes: readonly ChannelType[] | undefined;

  '~values'({ values, resolved }: MessageComponentInteraction) {
    return values.map((id) => resolved.channel(id)).filter((channel) => channel !== undefined);
  }

  override '~write'(
    customId: string,
    options: SelectMenu.ResourceOptions<SelectMenuDefaultValueType.Channel, Channel.Resolvable>,
  ) {
    return {
      ...super['~write'](customId, options),
      channelTypes: this.channelTypes,
    } as Payload.Body<APISelectMenuComponent>;
  }
}
