import type { CommandOptions, ModalInteraction } from 'bitzer';
import { type ApplicationCommandOptionType, ComponentType } from 'discord-api-types/v10';
import { Field } from './field.js';

export class FileField extends Field<
  ComponentType.FileUpload,
  Field.Data<ComponentType.FileUpload>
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
