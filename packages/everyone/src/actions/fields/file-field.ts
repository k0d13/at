import type { Attachment } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { ListField } from './list-field.js';

/** Returns the attachments uploaded through the modal. */
export class FileField extends ListField<ComponentType.FileUpload, Attachment> {
  readonly type = ComponentType.FileUpload;
}
