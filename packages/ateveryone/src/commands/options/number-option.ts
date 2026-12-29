import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { BaseOption } from './base-option.js';

/** An option that takes a number, which can have decimals. */
export class NumberOption<const IsRequired extends boolean = false> extends BaseOption<
  ApplicationCommandOptionType.Number,
  IsRequired
> {
  readonly type = ApplicationCommandOptionType.Number;
}
