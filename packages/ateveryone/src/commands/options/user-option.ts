import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { BaseOption } from './base-option.js';

/** An option that takes a user. */
export class UserOption<const IsRequired extends boolean = false> extends BaseOption<
  ApplicationCommandOptionType.User,
  IsRequired
> {
  readonly type = ApplicationCommandOptionType.User;
}
