import type { APIUserApplicationCommandInteraction } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { CommandInteraction } from './command-interaction.js';
import { Resolved } from './resolved.js';

/** Invocation of a user context menu command. */
export class UserCommandInteraction extends CommandInteraction<APIUserApplicationCommandInteraction> {
  readonly resolved: Resolved;

  constructor(client: Client, data: APIUserApplicationCommandInteraction) {
    super(client, data);
    this.resolved = new Resolved(client, data.data.resolved, this.guild);
  }

  /** User targeted by the command. */
  get targetUser() {
    return this.resolved.user(this['~data'].data.target_id)!;
  }

  /** Target member, or `undefined` outside a guild or if the user is not a member. */
  get targetMember() {
    return this.resolved.member(this['~data'].data.target_id);
  }
}
