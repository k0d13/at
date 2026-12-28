import type { EditInteractionResponseOptions } from '@discordjs/core/http-only';
import type {
  APIMessageComponentInteraction,
  APIModalInteractionResponseCallbackData,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Payload } from '#/utils/payload.js';
import { Message } from '../message.js';
import { RepliableInteraction } from './repliable-interaction.js';
import { Resolved } from './resolved.js';

export class ComponentInteraction extends RepliableInteraction<APIMessageComponentInteraction> {
  readonly message: Message;

  constructor(client: Client, data: APIMessageComponentInteraction) {
    super(client, data);
    this.message = new Message(client, { ...data.message, guild_id: data.guild_id });
  }

  get customId() {
    return this['~data'].data.custom_id;
  }
  get componentType() {
    return this['~data'].data.component_type;
  }

  // What was used, as it was on the message
  get component() {
    return this.message.resolveComponent(this.customId);
  }

  // What was picked, if this is a select menu. Ids can be looked up in resolved
  get values() {
    const { data } = this['~data'];
    return 'values' in data ? data.values : [];
  }

  get resolved() {
    const { data } = this['~data'];
    return new Resolved(this.client, 'resolved' in data ? data.resolved : undefined, this.guild);
  }

  async update(options: RepliableInteraction.EditOptions) {
    const result = await this['~respond'](() =>
      this.client.api.interactions //
        .updateMessage(this.id, this.token, {
          ...Message['~body']<EditInteractionResponseOptions>(options),
          with_response: true,
        }),
    );

    return new Message(this.client, {
      ...result.resource!.message!,
      guild_id: this['~data'].guild_id,
    });
  }

  async deferUpdate() {
    await this['~respond'](() =>
      this.client.api.interactions.deferMessageUpdate(this.id, this.token),
    );
  }

  async showModal(modal: Payload.Write<APIModalInteractionResponseCallbackData>) {
    await this['~respond'](() =>
      this.client.api.interactions.createModal(this.id, this.token, Payload.write(modal)),
    );
  }
}
