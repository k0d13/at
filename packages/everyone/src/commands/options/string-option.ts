import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { BaseOption } from './base-option.js';

/** Text option. The value narrows to those in `choices`, if set. */
export class StringOption<
  const IsRequired extends boolean = false,
  const Value extends string = string,
> extends BaseOption<ApplicationCommandOptionType.String, IsRequired, Value> {
  readonly type = ApplicationCommandOptionType.String;
}
