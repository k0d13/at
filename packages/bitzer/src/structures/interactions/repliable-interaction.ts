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
  export type ReplyOptions = Message.With<Omit<CreateInteractionResponseOptions, 'with_response'>>;
  export type FollowUpOptions = Message.With<CreateInteractionFollowUpResponseOptions>;
  export type EditOptions = Message.With<EditInteractionResponseOptions>;

  export interface DeferOptions {
    flags?: BitField.Resolvable<MessageFlags>;
  }
}

export abstract class RepliableInteraction<
  Data extends Interaction.Data = Interaction.Data,
> extends BaseInteraction<Data> {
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

  async deferReply({ flags = [] }: RepliableInteraction.DeferOptions = {}) {
    await this['~respond'](() =>
      this.client.api.interactions //
        .defer(this.id, this.token, { flags: Number(MessageFlagsBitField.resolve(flags)) }),
    );
  }

  // These are of the first reply, unless given the id of a follow up
  async fetchReply() {
    const data = await this.client.api.interactions //
      .getOriginalReply(this.applicationId, this.token);
    return new Message(this.client, { ...data, guild_id: this['~data'].guild_id });
  }

  async editReply(options: RepliableInteraction.EditOptions, id?: Snowflake) {
    const data = await this.client.api.interactions //
      .editReply(this.applicationId, this.token, Message['~body'](options), id);
    return new Message(this.client, { ...data, guild_id: this['~data'].guild_id });
  }

  async deleteReply(id?: Snowflake) {
    await this.client.api.interactions.deleteReply(this.applicationId, this.token, id);
  }

  async followUp(options: RepliableInteraction.FollowUpOptions) {
    const data = await this.client.api.interactions //
      .followUp(this.applicationId, this.token, Message['~body'](options));
    return new Message(this.client, { ...data, guild_id: this['~data'].guild_id });
  }
}
