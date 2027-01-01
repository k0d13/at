import type { APIChatInputApplicationCommandInteraction } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { CommandInteraction } from './command-interaction.js';
import { CommandOptions } from './command-options.js';
import { Resolved } from './resolved.js';

/** Invocation of a chat input command. */
export class ChatInputCommandInteraction extends CommandInteraction<APIChatInputApplicationCommandInteraction> {
  readonly resolved: Resolved;

  constructor(client: Client, data: APIChatInputApplicationCommandInteraction) {
    super(client, data);
    this.resolved = new Resolved(client, data.data.resolved, this.guild);
  }

  get options() {
    return new CommandOptions(this['~data'].data.options ?? [], this.resolved);
  }
}
