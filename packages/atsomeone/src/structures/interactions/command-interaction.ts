import {
  type APIApplicationCommandInteraction,
  type APIModalInteractionResponseCallbackData,
  ApplicationCommandType,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Payload } from '#/utils/payload.js';
import { Message } from '../message.js';
import { CommandOptions } from './command-options.js';
import { RepliableInteraction } from './repliable-interaction.js';
import { Resolved } from './resolved.js';

/** A slash, user or message command being used. */
export class CommandInteraction extends RepliableInteraction<APIApplicationCommandInteraction> {
  /** Empty for a message command, whose message is `targetMessage`. */
  readonly resolved: Resolved;

  /** What a message context menu command was used on. Undefined for any other command. */
  readonly targetMessage: Message | undefined;

  constructor(client: Client, interaction: APIApplicationCommandInteraction) {
    super(client, interaction);
    const { data, guild_id } = interaction;

    if (data.type === ApplicationCommandType.Message) {
      const message = data.resolved.messages[data.target_id]!;
      this.targetMessage = new Message(client, { ...message, guild_id });
      this.resolved = new Resolved(client);
      return;
    }

    const resolved = 'resolved' in data ? data.resolved : undefined;
    this.resolved = new Resolved(client, resolved, this.guild);
  }

  get commandId() {
    return this['~data'].data.id;
  }
  get commandName() {
    return this['~data'].data.name;
  }
  get commandType() {
    return this['~data'].data.type;
  }

  /** Empty unless this is a slash command. */
  get options() {
    const { data } = this['~data'];
    const options = data.type === ApplicationCommandType.ChatInput ? data.options : undefined;
    return new CommandOptions(options ?? [], this.resolved);
  }

  /** What a user context menu command was used on. Undefined for any other command. */
  get targetUser() {
    const { data } = this['~data'];
    if (data.type !== ApplicationCommandType.User) return undefined;
    return this.resolved.user(data.target_id);
  }

  /** Undefined unless a user command was used on a member of the guild. */
  get targetMember() {
    const { data } = this['~data'];
    if (data.type !== ApplicationCommandType.User) return undefined;
    return this.resolved.member(data.target_id);
  }

  /** Respond with a modal. */
  async showModal(modal: Payload.Write<APIModalInteractionResponseCallbackData>) {
    await this['~respond'](() =>
      this.client.api.interactions.createModal(this.id, this.token, Payload.write(modal)),
    );
  }
}
