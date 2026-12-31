import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { BaseOption } from './base-option.js';

/** Boolean option. */
export class BooleanOption<const IsRequired extends boolean = false> extends BaseOption<
  ApplicationCommandOptionType.Boolean,
  IsRequired
> {
  readonly type = ApplicationCommandOptionType.Boolean;
}
