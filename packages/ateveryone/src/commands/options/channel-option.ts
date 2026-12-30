import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { BaseOption } from './base-option.js';

/** Channel selection option. */
export class ChannelOption<const IsRequired extends boolean = false> extends BaseOption<
  ApplicationCommandOptionType.Channel,
  IsRequired
> {
  readonly type = ApplicationCommandOptionType.Channel;
}
