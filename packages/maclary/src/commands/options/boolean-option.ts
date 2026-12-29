import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { Option } from './option.js';

export class BooleanOption<const R extends boolean = false> extends Option<
  ApplicationCommandOptionType.Boolean,
  R
> {
  readonly type = ApplicationCommandOptionType.Boolean;
}
