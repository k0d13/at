import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { BaseOption } from './base-option.js';

/** Numeric option that accepts decimals. The value narrows to those in `choices`, if set. */
export class NumberOption<
  const IsRequired extends boolean = false,
  const Value extends number = number,
> extends BaseOption<ApplicationCommandOptionType.Number, IsRequired, Value> {
  readonly type = ApplicationCommandOptionType.Number;
}
