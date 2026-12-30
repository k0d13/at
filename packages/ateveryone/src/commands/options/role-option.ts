import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { BaseOption } from './base-option.js';

/** Role selection option. */
export class RoleOption<const IsRequired extends boolean = false> extends BaseOption<
  ApplicationCommandOptionType.Role,
  IsRequired
> {
  readonly type = ApplicationCommandOptionType.Role;
}
