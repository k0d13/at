import type { EditInteractionResponseOptions } from '@discordjs/core/http-only';
import type {
  APIMessageComponentInteraction,
  APIModalSubmitInteraction,
} from 'discord-api-types/v10';
import { Message } from '../message.js';
import { RepliableInteraction } from './repliable-interaction.js';

// Any that can come from a message, and change it
export abstract class UpdatableInteraction<
  Data extends APIMessageComponentInteraction | APIModalSubmitInteraction =
    | APIMessageComponentInteraction
    | APIModalSubmitInteraction,
> extends RepliableInteraction<Data> {
  get customId() {
    return this['~data'].data.custom_id;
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
}
