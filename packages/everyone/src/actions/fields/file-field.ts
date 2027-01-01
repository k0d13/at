import type { ModalSubmitInteraction } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** Returns the attachments uploaded through the modal. */
export class FileField extends BaseField<ComponentType.FileUpload> {
  readonly type = ComponentType.FileUpload;

  '~read'(value: ModalSubmitInteraction.Value, { resolved }: ModalSubmitInteraction) {
    const ids = (value ?? []) as string[];

    return ids
      .map((id) => resolved.attachment(id))
      .filter((attachment) => attachment !== undefined);
  }
}
