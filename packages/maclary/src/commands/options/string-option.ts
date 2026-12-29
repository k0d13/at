import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { Option } from './option.js';

export class StringOption<const R extends boolean = false> extends Option<
  ApplicationCommandOptionType.String,
  R
> {
  readonly type = ApplicationCommandOptionType.String;
}
