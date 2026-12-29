import type { ModalInteraction, Payload } from 'bitzer';
import type { APIModalInteractionResponseCallbackData } from 'discord-api-types/v10';
import { Action } from './action.js';
import type { Field } from './fields/field.js';

export namespace Modal {
  // What run is given, for a modal to say with its own class
  export type Interaction<M extends Modal> = ModalInteraction & Action.Proof<M>;
  export type State<M extends Modal> = Action.State<M>;
  export type Fields<M extends Modal> = { [K in keyof M['fields']]: Field.Value<M['fields'][K]> };

  export interface Options<M extends Modal> {
    title?: string;
    // Such as a value to start with
    fields?: { [K in keyof M['fields']]?: Partial<M['fields'][K]['~data']> };
  }
}

export abstract class Modal extends Action {
  abstract readonly title: string;
  abstract readonly fields: Record<string, Field>;

  // This modal to show. The options are for when one differs from the rest
  static with<M extends Modal>(
    this: new () => M,
    ...[state, options]: Action.With<M, Modal.Options<M>>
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
