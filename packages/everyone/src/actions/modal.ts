import type { ModalSubmitInteraction } from 'atsomeone';
import type { APIModalInteractionResponseCallbackData } from 'discord-api-types/v10';
import { BaseAction } from './base-action.js';
import type { BaseField } from './fields/base-field.js';

export namespace Modal {
  /** Interaction passed to `run`, including properties guaranteed by middleware. */
  export type Interaction<Self extends Modal> = ModalSubmitInteraction & BaseAction.Proof<Self>;

  /** State passed to `run`, inferred from the action's `state` declaration. */
  export type State<Self extends Modal> = BaseAction.State<Self>;

  /** Submitted values keyed by the modal's `fields` declaration. */
  export type Fields<Self extends Modal> = {
    [Key in keyof Self['fields']]: BaseField.Value<Self['fields'][Key]>;
  };

  /** Overrides for a single modal opened with `Modal.with`. */
  export interface Options<Self extends Modal> {
    /** Title for this instance of the modal. */
    title?: string;
    /** Field overrides by key, including prefilled values. */
    fields?: { [Key in keyof Self['fields']]?: BaseField.Overrides<Self['fields'][Key]> };
  }
}

/**
 * A form that handles submissions with typed fields and state.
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

  /** Fields in display order. Each key identifies the corresponding submitted value in `run`. */
  abstract readonly fields: Record<string, BaseField>;

  /**
   * Creates a modal with the supplied state and optional title and field overrides.
   *
   * @throws If the custom ID exceeds 100 characters.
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

  /** Handles a submission with the entered values and the modal's original state. */
  abstract run(
    interaction: ModalSubmitInteraction,
    fields: Record<string, unknown>,
    state: Record<string, unknown>,
  ): unknown;

  async '~handle'(interaction: ModalSubmitInteraction) {
    const fields = Object.entries(this.fields).map(([name, field]) => [
      name,
      field['~read'](interaction.fields['~data'].get(name)?.value ?? null, interaction),
    ]);
    const state = this['~state'](interaction.customId);
    await this.run(interaction, Object.fromEntries(fields), state);
  }
}
