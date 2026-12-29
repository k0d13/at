import { ApplicationCommandOptionType } from 'discord-api-types/v10';
import { Option } from './option.js';

export class AttachmentOption<const R extends boolean = false> extends Option<
  ApplicationCommandOptionType.Attachment,
  R
> {
  readonly type = ApplicationCommandOptionType.Attachment;
}
