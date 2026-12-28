import {
  type APIApplicationCommandInteraction,
  type APIModalInteractionResponseCallbackData,
  ApplicationCommandType,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { Message } from '../message.js';
import { CommandOptions } from './command-options.js';
import { RepliableInteraction } from './repliable-interaction.js';
import { Resolved } from './resolved.js';

export class CommandInteraction extends RepliableInteraction<APIApplicationCommandInteraction> {
  get commandId() {
    return this['~data'].data.id;
  }
  get commandName() {
    return this['~data'].data.name;
  }
  get commandType() {
    return this['~data'].data.type;
  }

  get resolved() {
    const { data } = this['~data'];
    // A message command only has its message, which is targetMessage
    const resolved =
      'resolved' in data && data.type !== ApplicationCommandType.Message
        ? data.resolved
        : undefined;

    return new Resolved(this.client, resolved, this.guild);
  }

  // Empty unless this is a slash command
  get options() {
    const { data } = this['~data'];
    const options = data.type === ApplicationCommandType.ChatInput ? data.options : undefined;
    return new CommandOptions(options ?? [], this.resolved);
  }

  // What a context menu command was used on
  get targetUser() {
    const { data } = this['~data'];
    if (data.type !== ApplicationCommandType.User) return undefined;
    return this.resolved.user(data.target_id);
  }

  get targetMember() {
    const { data } = this['~data'];
    if (data.type !== ApplicationCommandType.User) return undefined;
    return this.resolved.member(data.target_id);
  }

  get targetMessage() {
    const { data } = this['~data'];
    if (data.type !== ApplicationCommandType.Message) return undefined;

    return new Message(this.client, {
      ...data.resolved.messages[data.target_id]!,
      guild_id: this['~data'].guild_id,
    });
  }

  async showModal(modal: Payload.Write<APIModalInteractionResponseCallbackData>) {
    await this['~respond'](() =>
      this.client.api.interactions.createModal(this.id, this.token, Payload.write(modal)),
    );
  }
}
