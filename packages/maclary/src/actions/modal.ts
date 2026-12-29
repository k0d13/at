import type { ModalInteraction, Payload } from 'bitzer';
import type { APIModalInteractionResponseCallbackData } from 'discord-api-types/v10';
import { BaseAction } from './base-action.js';
import type { BaseField } from './fields/base-field.js';

export namespace Modal {
  // What run is given, for a modal to say with its own class
  export type Interaction<Self extends Modal> = ModalInteraction & BaseAction.Proof<Self>;
  export type State<Self extends Modal> = BaseAction.State<Self>;
  export type Fields<Self extends Modal> = {
    [Key in keyof Self['fields']]: BaseField.Value<Self['fields'][Key]>;
  };

  export interface Options<Self extends Modal> {
    title?: string;
    // Such as a value to start with
    fields?: { [Key in keyof Self['fields']]?: Partial<Self['fields'][Key]['~data']> };
  }
}

export abstract class Modal extends BaseAction {
  abstract readonly title: string;
  abstract readonly fields: Record<string, BaseField>;

  // This modal to show. The options are for when one differs from the rest
  static with<Self extends Modal>(
    this: new () => Self,
    ...[state, options]: BaseAction.With<Self, Modal.Options<Self>>
  ): Payload.Body<APIModalInteractionResponseCallbackData> {
    const modal = new this();
    const { title = modal.title, fields = {} } = (options ?? {}) as Modal.Options<Modal>;

    return {
      title,
      customId: modal['~customId'](state),
      components: Object.entries(modal.fields).map(([name, field]) =>
        field['~write'](name, fields[name]),
      ),
    };
  }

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
