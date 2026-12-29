import type { ModalInteraction } from 'atsomeone';
import type { APIModalInteractionResponseCallbackData } from 'discord-api-types/v10';
import { BaseAction } from './base-action.js';
import type { BaseField } from './fields/base-field.js';

export namespace Modal {
  /** What `run` is given, for a modal to say with its own class. */
  export type Interaction<Self extends Modal> = ModalInteraction & BaseAction.Proof<Self>;

  /** The state `run` is given, for a modal to say with its own class. */
  export type State<Self extends Modal> = BaseAction.State<Self>;

  /** What was filled in, keyed like `fields`. */
  export type Fields<Self extends Modal> = {
    [Key in keyof Self['fields']]: BaseField.Value<Self['fields'][Key]>;
  };

  /** What `with` can change about one showing of a modal. */
  export interface Options<Self extends Modal> {
    /** Title to show instead of that of the class */
    title?: string;
    /** Changes to fields by key, such as a value to start with */
    fields?: { [Key in keyof Self['fields']]?: Partial<Self['fields'][Key]['~data']> };
  }
}

/**
 * A form to show someone, that runs code when they submit it.
 *
 * @example
 * ```ts
 * class RenameModal extends Modal {
 *   id = 'rename-modal';
 *   title = 'Rename tag';
 *   override state = { tag: String };
 *   fields = { name: new TextField({ label: 'New name', maxLength: 50 }) };
 *
 *   async run(
 *     interaction: Modal.Interaction<RenameModal>,
 *     { name }: Modal.Fields<RenameModal>,
 *     { tag }: Modal.State<RenameModal>,
 *   ) {
 *     await interaction.reply(`Renamed ${tag} to ${name}`);
 *   }
 * }
 *
 * await interaction.showModal(RenameModal.with({ tag }, { fields: { name: { value: tag } } }));
 * ```
 */
export abstract class Modal extends BaseAction {
  abstract readonly title: string;

  /** What to ask for, in the order shown. Each key names its value in what `run` is given. */
  abstract readonly fields: Record<string, BaseField>;

  /**
   * This modal to show. The options are for when one differs from the rest.
   *
   * @throws If the custom id would be over 100 characters
   */
  static with<Self extends Modal>(
    this: new () => Self,
    ...[state, options]: BaseAction.With<Self, Modal.Options<Self>>
  ): BaseAction.Sent<APIModalInteractionResponseCallbackData> {
    const modal = new this();
    const { title = modal.title, fields = {} } = (options ?? {}) as Modal.Options<Modal>;

    return modal['~send']<APIModalInteractionResponseCallbackData>({
      title,
      customId: modal['~customId'](state),
      components: Object.entries(modal.fields).map(([name, field]) =>
        field['~write'](name, fields[name]),
      ),
    });
  }

  /** Answer a submission, with what was filled in and the state it was shown with. */
  abstract run(
    interaction: ModalInteraction,
    fields: Record<string, unknown>,
    state: Record<string, unknown>,
  ): unknown;

  async '~handle'(interaction: ModalInteraction) {
    const fields = Object.entries(this.fields).map(([name, field]) => [
      name,
      field['~read'](interaction.fields.get(name) ?? null, interaction),
    ]);
    const state = this['~state'](interaction.customId);
    await this.run(interaction, Object.fromEntries(fields), state);
  }
}
