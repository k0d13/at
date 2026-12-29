import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { BaseOption } from './base-option.js';

export class ChannelOption<const IsRequired extends boolean = false> extends BaseOption<
  ApplicationCommandOptionType.Channel,
  IsRequired
> {
  readonly type = ApplicationCommandOptionType.Channel;
}
