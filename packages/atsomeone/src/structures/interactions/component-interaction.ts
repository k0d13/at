import type {
  APIMessageComponentInteraction,
  APIModalInteractionResponseCallbackData,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Payload } from '#/utils/payload.js';
import { Message } from '../message.js';
import { Resolved } from './resolved.js';
import { UpdatableInteraction } from './updatable-interaction.js';

/** A button, select menu or other component on a message being used. */
export class ComponentInteraction extends UpdatableInteraction<APIMessageComponentInteraction> {
  readonly message: Message;
  readonly resolved: Resolved;

  constructor(client: Client, data: APIMessageComponentInteraction) {
    super(client, data);
    this.message = new Message(client, { ...data.message, guild_id: data.guild_id });

    const resolved = 'resolved' in data.data ? data.data.resolved : undefined;
    this.resolved = new Resolved(client, resolved, this.guild);
  }

  get componentType() {
    return this['~data'].data.component_type;
  }

  /** What was used, as it was on the message. */
  get component() {
    return this.message.resolveComponent(this.customId);
  }

  /** What was picked, if this is a select menu. Ids can be looked up in `resolved`. */
  get values() {
    const { data } = this['~data'];
    return 'values' in data ? data.values : [];
  }

  /** Respond with a modal. */
  async showModal(modal: Payload.Write<APIModalInteractionResponseCallbackData>) {
    await this['~respond'](() =>
      this.client.api.interactions.createModal(this.id, this.token, Payload.write(modal)),
    );
  }
}
