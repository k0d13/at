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
  /** A first reply, or just its content. */
  export type ReplyOptions = Message.With<Omit<CreateInteractionResponseOptions, 'with_response'>>;

  /** A message after the first reply, or just its content. */
  export type FollowUpOptions = Message.With<CreateInteractionFollowUpResponseOptions>;

  /** What to change about a reply, or just its new content. */
  export type EditOptions = Message.With<EditInteractionResponseOptions>;

  /** How to defer a reply. */
  export interface DeferOptions {
    /** Such as `Ephemeral`, for only the user to see the reply */
    flags?: BitField.Resolvable<MessageFlags>;
  }
}

/** An interaction that can be replied to. */
export abstract class RepliableInteraction<
  Data extends Interaction.Data = Interaction.Data,
> extends BaseInteraction<Data> {
  /** Reply with a message, as the first response. */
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

  /** Show a loading state now, and send the reply later with `editReply`. */
  async deferReply({ flags = [] }: RepliableInteraction.DeferOptions = {}) {
    await this['~respond'](() =>
      this.client.api.interactions //
        .defer(this.id, this.token, { flags: Number(MessageFlagsBitField.resolve(flags)) }),
    );
  }

  /** Fetch the first reply. */
  async fetchReply() {
    const data = await this.client.api.interactions //
      .getOriginalReply(this.applicationId, this.token);
    return new Message(this.client, { ...data, guild_id: this['~data'].guild_id });
  }

  /** Edit the first reply, or the follow up with this id. */
  async editReply(options: RepliableInteraction.EditOptions, id?: Snowflake) {
    const data = await this.client.api.interactions //
      .editReply(this.applicationId, this.token, Message['~body'](options), id);
    return new Message(this.client, { ...data, guild_id: this['~data'].guild_id });
  }

  /** Delete the first reply, or the follow up with this id. */
  async deleteReply(id?: Snowflake) {
    await this.client.api.interactions.deleteReply(this.applicationId, this.token, id);
  }

  /** Send another message after the first response. */
  async followUp(options: RepliableInteraction.FollowUpOptions) {
    const data = await this.client.api.interactions //
      .followUp(this.applicationId, this.token, Message['~body'](options));
    return new Message(this.client, { ...data, guild_id: this['~data'].guild_id });
  }
}
