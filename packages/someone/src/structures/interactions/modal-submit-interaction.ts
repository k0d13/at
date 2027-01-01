import { Collection } from '@discordjs/collection';
import { type APIModalSubmitInteraction, ComponentType } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Message } from '../message.js';
import { Resolved } from './resolved.js';
import { UpdatableInteraction } from './updatable-interaction.js';

export namespace ModalSubmitInteraction {
  /** Submitted value of one modal field. */
  export type Value = string | number | boolean | string[] | null;
}

/** A submitted modal form. */
export class ModalSubmitInteraction extends UpdatableInteraction<APIModalSubmitInteraction> {
  /** Submitted field values keyed by custom ID. Use `resolved` to look up IDs. */
  readonly fields = new Collection<string, ModalSubmitInteraction.Value>();

  /**
   * Message whose component opened the modal, if any. Only submissions with a source message
   * support updates.
   */
  readonly message: Message | undefined;

  readonly resolved: Resolved;

  constructor(client: Client, data: APIModalSubmitInteraction) {
    super(client, data);
    this.resolved = new Resolved(client, data.data.resolved, this.guild);
    if (data.message)
      this.message = new Message(client, { ...data.message, guild_id: data.guild_id });

    for (const row of data.data.components) {
      if (row.type === ComponentType.ActionRow)
        for (const field of row.components) this.fields.set(field.custom_id, field.value);

      if (row.type === ComponentType.Label) {
        const field = row.component;
        this.fields.set(field.custom_id, 'values' in field ? field.values : field.value);
      }
    }
  }
}
