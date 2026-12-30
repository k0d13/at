import type { APIUserApplicationCommandInteraction } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { CommandInteraction } from './command-interaction.js';
import { Resolved } from './resolved.js';

/** A command being used by right clicking a user. */
export class UserCommandInteraction extends CommandInteraction<APIUserApplicationCommandInteraction> {
  readonly resolved: Resolved;

  constructor(client: Client, data: APIUserApplicationCommandInteraction) {
    super(client, data);
    this.resolved = new Resolved(client, data.data.resolved, this.guild);
  }

  /** The user it was used on. */
  get targetUser() {
    return this.resolved.user(this['~data'].data.target_id)!;
  }

  /** The member it was used on. Undefined outside a guild, or if they are not in it. */
  get targetMember() {
    return this.resolved.member(this['~data'].data.target_id);
  }
}
