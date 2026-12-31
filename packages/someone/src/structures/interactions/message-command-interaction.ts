import type { APIMessageApplicationCommandInteraction } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Message } from '../message.js';
import { CommandInteraction } from './command-interaction.js';

/** Invocation of a message context menu command. */
export class MessageCommandInteraction extends CommandInteraction<APIMessageApplicationCommandInteraction> {
  /** Message targeted by the command. */
  readonly targetMessage: Message;

  constructor(client: Client, data: APIMessageApplicationCommandInteraction) {
    super(client, data);
    const message = data.data.resolved.messages[data.data.target_id]!;
    this.targetMessage = new Message(client, { ...message, guild_id: data.guild_id });
  }
}
