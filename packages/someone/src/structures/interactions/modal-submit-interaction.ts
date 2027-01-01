import type { APIModalSubmitInteraction } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Message } from '../message.js';
import { ModalSubmitFields } from './modal-submit-fields.js';
import { Resolved } from './resolved.js';
import { UpdatableInteraction } from './updatable-interaction.js';

export namespace ModalSubmitInteraction {
  /** Submitted value of one modal field. */
  export type Value = string | number | boolean | string[] | null;
}

/** A submitted modal form. */
export class ModalSubmitInteraction extends UpdatableInteraction<APIModalSubmitInteraction> {
  /** Submitted fields, read by custom ID. */
  readonly fields: ModalSubmitFields;

  /**
   * Message whose component opened the modal, if any. Only submissions with a source message
   * support updates.
   */
  readonly message: Message | undefined;

  readonly resolved: Resolved;

  constructor(client: Client, data: APIModalSubmitInteraction) {
    super(client, data);
    this.resolved = new Resolved(client, data.data.resolved, this.guild);
    this.fields = new ModalSubmitFields(data.data.components, this.resolved);
    if (data.message)
      this.message = new Message(client, { ...data.message, guild_id: data.guild_id });
  }
}
