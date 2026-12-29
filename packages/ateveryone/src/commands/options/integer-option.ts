import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { BaseOption } from './base-option.js';

/** An option that takes a whole number. */
export class IntegerOption<const IsRequired extends boolean = false> extends BaseOption<
  ApplicationCommandOptionType.Integer,
  IsRequired
> {
  readonly type = ApplicationCommandOptionType.Integer;
}
