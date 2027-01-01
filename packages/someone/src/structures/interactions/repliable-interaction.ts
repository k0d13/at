import type {
  CreateInteractionFollowUpResponseOptions,
  CreateInteractionResponseOptions,
  EditInteractionResponseOptions,
} from '@discordjs/core/http-only';
import type { MessageFlags, Snowflake } from 'discord-api-types/v10';
import type { BitField } from '#/utils/bit-fields/bit-field.js';
import { MessageFlagsBitField } from '#/utils/bit-fields/message-flags-bit-field.js';
import { Message } from '../message.js';
import { BaseInteraction } from './base-interaction.js';
import type { Interaction } from './interaction.js';

export namespace RepliableInteraction {
  /** Initial reply payload or plain text content. */
  export type ReplyOptions = Message.With<Omit<CreateInteractionResponseOptions, 'with_response'>>;

  /** Follow-up message payload or plain text content. */
  export type FollowUpOptions = Message.With<CreateInteractionFollowUpResponseOptions>;

  /** Reply edits or replacement text content. */
  export type EditOptions = Message.With<EditInteractionResponseOptions>;

  /** Options for deferring the initial response. */
  export interface DeferOptions {
    /** Reply flags. `MessageFlags.Ephemeral` limits visibility to the caller. */
    flags?: BitField.Resolvable<MessageFlags>;
  }
}

/** An interaction that accepts a message as its initial response. */
export abstract class RepliableInteraction<
  Data extends Interaction.Data = Interaction.Data,
> extends BaseInteraction<Data> {
  /** Sends the initial response and returns the resulting message. */
  async reply(options: RepliableInteraction.ReplyOptions) {
    const result = await this['~respond'](() =>
      this.client.api.interactions //
        .reply(this.id, this.token, {
          ...Message['~body']<CreateInteractionResponseOptions>(options),
          with_response: true,
        }),
    );

    return new Message(this.client, {
      ...result.resource!.message!,
      guild_id: this['~data'].guild_id,
    });
  }

  /**
   * Acknowledges the interaction with a loading indicator. Use `editReply` to supply the result
   * later. Set ephemeral visibility when deferring.
   */
  async deferReply({ flags = [] }: RepliableInteraction.DeferOptions = {}) {
    await this['~respond'](() =>
      this.client.api.interactions //
        .defer(this.id, this.token, { flags: Number(MessageFlagsBitField.resolve(flags)) }),
    );
  }

  /** Fetches the original reply or the specified follow-up message. */
  async fetchReply(id?: Snowflake) {
    const data = await this.client.api.webhooks.getMessage(
      this.applicationId,
      this.token,
      id ?? '@original',
    );
    return new Message(this.client, { ...data, guild_id: this['~data'].guild_id });
  }

  /** Edits the original reply or, when `id` is supplied, the specified follow-up message. */
  async editReply(options: RepliableInteraction.EditOptions, id?: Snowflake) {
    const data = await this.client.api.interactions //
      .editReply(this.applicationId, this.token, Message['~body'](options), id);
    return new Message(this.client, { ...data, guild_id: this['~data'].guild_id });
  }

  /** Deletes the original reply or, when `id` is supplied, the specified follow-up message. */
  async deleteReply(id?: Snowflake) {
    await this.client.api.interactions.deleteReply(this.applicationId, this.token, id);
  }

  /** Sends a follow-up message after the initial response. */
  async followUp(options: RepliableInteraction.FollowUpOptions) {
    const data = await this.client.api.interactions //
      .followUp(this.applicationId, this.token, Message['~body'](options));
    return new Message(this.client, { ...data, guild_id: this['~data'].guild_id });
  }
}
