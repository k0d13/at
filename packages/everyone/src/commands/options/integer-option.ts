import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { BaseOption } from './base-option.js';

/** Integer option. */
export class IntegerOption<const IsRequired extends boolean = false> extends BaseOption<
  ApplicationCommandOptionType.Integer,
  IsRequired
> {
  readonly type = ApplicationCommandOptionType.Integer;
}
