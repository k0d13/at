import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { Option } from './option.js';

export class ChannelOption<const R extends boolean = false> extends Option<
  ApplicationCommandOptionType.Channel,
  R
> {
  readonly type = ApplicationCommandOptionType.Channel;
}
