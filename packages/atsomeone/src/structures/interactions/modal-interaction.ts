import { Collection } from '@discordjs/collection';
import { type APIModalSubmitInteraction, ComponentType } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Message } from '../message.js';
import { Resolved } from './resolved.js';
import { UpdatableInteraction } from './updatable-interaction.js';

export namespace ModalInteraction {
  /** What one field of a modal was filled in with. */
  export type Value = string | number | boolean | string[] | null;
}

/** A modal being submitted. */
export class ModalInteraction extends UpdatableInteraction<APIModalSubmitInteraction> {
  /** What was filled in, by custom id. Ids can be looked up in `resolved`. */
  readonly fields = new Collection<string, ModalInteraction.Value>();

  /** The message whose component opened this, if one did. Only then can it be updated. */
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
