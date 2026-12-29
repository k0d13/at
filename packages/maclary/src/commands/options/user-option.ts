import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { Option } from './option.js';

export class UserOption<const R extends boolean = false> extends Option<
  ApplicationCommandOptionType.User,
  R
> {
  readonly type = ApplicationCommandOptionType.User;
}
