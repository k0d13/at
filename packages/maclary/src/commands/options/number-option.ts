import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { Option } from './option.js';

export class NumberOption<const R extends boolean = false> extends Option<
  ApplicationCommandOptionType.Number,
  R
> {
  readonly type = ApplicationCommandOptionType.Number;
}
