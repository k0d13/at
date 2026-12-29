import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { Option } from './option.js';

export class RoleOption<const R extends boolean = false> extends Option<
  ApplicationCommandOptionType.Role,
  R
> {
  readonly type = ApplicationCommandOptionType.Role;
}
