import type {
  APIMessageComponentInteraction,
  APIModalInteractionResponseCallbackData,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Payload } from '#/utils/payload.js';
import { Message } from '../message.js';
import { Resolved } from './resolved.js';
import { UpdatableInteraction } from './updatable-interaction.js';

/** A click or selection on a message component. */
export class MessageComponentInteraction extends UpdatableInteraction<APIMessageComponentInteraction> {
  readonly message: Message;
  readonly resolved: Resolved;

  constructor(client: Client, data: APIMessageComponentInteraction) {
    super(client, data);
    this.message = new Message(client, { ...data.message, guild_id: data.guild_id });

    const resolved = 'resolved' in data.data ? data.data.resolved : undefined;
    this.resolved = new Resolved(client, resolved, this.guild);
  }

  get componentType() {
    return this[' data'].data.component_type;
  }

  /** Component that triggered this interaction, as represented on the original message. */
  get component() {
    return this.message.resolveComponent(this.customId);
  }

  /** Selected menu values. Use `resolved` to look up IDs. */
  get values() {
    const { data } = this[' data'];
    return 'values' in data ? data.values : [];
  }

  /** Opens a modal as the initial response. */
  async showModal(modal: Payload.Write<APIModalInteractionResponseCallbackData>) {
    await this[' respond'](() =>
      this.client.api.interactions.createModal(this.id, this.token, Payload.write(modal)),
    );
  }
}
