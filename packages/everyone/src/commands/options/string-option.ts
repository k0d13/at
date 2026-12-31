import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { BaseOption } from './base-option.js';

/** Text option. */
export class StringOption<const IsRequired extends boolean = false> extends BaseOption<
  ApplicationCommandOptionType.String,
  IsRequired
> {
  readonly type = ApplicationCommandOptionType.String;
}
