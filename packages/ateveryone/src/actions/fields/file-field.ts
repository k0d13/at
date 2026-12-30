import type { ModalInteraction } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** A file upload in a modal, giving the attachments uploaded. */
export class FileField extends BaseField<ComponentType.FileUpload> {
  readonly type = ComponentType.FileUpload;

  '~read'(value: ModalInteraction.Value, { resolved }: ModalInteraction) {
    const ids = (value ?? []) as string[];

    return ids
      .map((id) => resolved.attachment(id))
      .filter((attachment) => attachment !== undefined);
  }
}
