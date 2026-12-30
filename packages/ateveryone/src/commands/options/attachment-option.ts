import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { BaseOption } from './base-option.js';

/** File attachment option. */
export class AttachmentOption<const IsRequired extends boolean = false> extends BaseOption<
  ApplicationCommandOptionType.Attachment,
  IsRequired
> {
  readonly type = ApplicationCommandOptionType.Attachment;
}
