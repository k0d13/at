import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { BaseOption } from './base-option.js';

/** User or role selection option. */
export class MentionableOption<const IsRequired extends boolean = false> extends BaseOption<
  ApplicationCommandOptionType.Mentionable,
  IsRequired
> {
  readonly type = ApplicationCommandOptionType.Mentionable;
}
