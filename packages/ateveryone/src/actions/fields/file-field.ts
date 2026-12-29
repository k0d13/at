import type { CommandOptions, ModalInteraction } from 'atsomeone';
import { type ApplicationCommandOptionType, ComponentType } from 'discord-api-types/v10';
import { BaseField } from './base-field.js';

/** A file upload in a modal, giving the attachments uploaded. */
export class FileField extends BaseField<
  ComponentType.FileUpload,
  BaseField.Data<ComponentType.FileUpload>
> {
  readonly type = ComponentType.FileUpload;

  '~read'(value: ModalInteraction.Value, { resolved }: ModalInteraction) {
    const ids = (value ?? []) as string[];

    return ids
      .map(
        (id) =>
          resolved.attachment(id) as
            | CommandOptions.Types[ApplicationCommandOptionType.Attachment]
            | undefined,
      )
      .filter((attachment) => attachment !== undefined);
  }
}
