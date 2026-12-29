import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { Option } from './option.js';

export class IntegerOption<const R extends boolean = false> extends Option<
  ApplicationCommandOptionType.Integer,
  R
> {
  readonly type = ApplicationCommandOptionType.Integer;
}
