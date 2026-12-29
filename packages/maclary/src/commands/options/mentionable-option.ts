import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { Option } from './option.js';

export class MentionableOption<const R extends boolean = false> extends Option<
  ApplicationCommandOptionType.Mentionable,
  R
> {
  readonly type = ApplicationCommandOptionType.Mentionable;
}
