import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { BaseOption } from './base-option.js';

/** Integer option. The value narrows to those in `choices`, if set. */
export class IntegerOption<
  const IsRequired extends boolean = false,
  const Value extends number = number,
> extends BaseOption<ApplicationCommandOptionType.Integer, IsRequired, Value> {
  readonly type = ApplicationCommandOptionType.Integer;
}
