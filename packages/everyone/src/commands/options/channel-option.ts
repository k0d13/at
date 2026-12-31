import type { Channel } from 'atsomeone';
import { ApplicationCommandOptionType, type ChannelType } from 'discord-api-types/v10';
import { BaseOption } from './base-option.js';

export namespace ChannelOption {
  /** Channel option configuration. */
  export type Data<IsRequired extends boolean, Type extends ChannelType> = BaseOption.Data<
    ApplicationCommandOptionType.Channel,
    IsRequired
  > & {
    /** Allowed channel types. Omit to allow all types. */
    channelTypes?: readonly Type[];
  };
}

/** Channel selection option. The value narrows to the classes for `channelTypes`, if set. */
export class ChannelOption<
  const IsRequired extends boolean = false,
  const Type extends ChannelType = ChannelType,
> extends BaseOption<ApplicationCommandOptionType.Channel, IsRequired, Channel.Of<Type>> {
  readonly type = ApplicationCommandOptionType.Channel;

  // Accepts `channelTypes` and infers the channel classes from it
  constructor(data: ChannelOption.Data<IsRequired, Type>) {
    super(data);
  }
}
