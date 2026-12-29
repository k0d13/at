import type {
  APIApplicationCommand,
  RESTPatchAPIApplicationCommandJSONBody,
  RESTPostAPIApplicationCommandsJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import type { ApplicationCommandManager } from '#/managers/application-command-manager.js';
import { PermissionsBitField } from '#/utils/bit-fields/permissions-bit-field.js';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';

export namespace ApplicationCommand {
  export type Resolvable = Snowflake | ApplicationCommand;
  export type Options = Payload.Write<RESTPostAPIApplicationCommandsJSONBody>;
  export type EditOptions = Payload.Write<RESTPatchAPIApplicationCommandJSONBody>;
}

export class ApplicationCommand extends BaseSnowflake<APIApplicationCommand> {
  readonly #manager: ApplicationCommandManager;

  constructor(client: Client, data: APIApplicationCommand, manager: ApplicationCommandManager) {
    super(client, data);
    this.#manager = manager;
  }

  // Only slash commands can be mentioned, and one with subcommands only by them
  override toString() {
    return `</${this.name}:${this.id}>`;
  }

  get type() {
    return this['~data'].type;
  }
  get name() {
    return this['~data'].name;
  }
  get description() {
    return this['~data'].description;
  }
  get options() {
    return Payload.read(this['~data'].options ?? []);
  }
  get guildId() {
    return this['~data'].guild_id;
  }

  get defaultMemberPermissions() {
    const permissions = this['~data'].default_member_permissions;
    return permissions ? new PermissionsBitField(BigInt(permissions)) : undefined;
  }

  async fetch() {
    return this.#manager.fetch(this);
  }

  async edit(options: ApplicationCommand.EditOptions) {
    return this.#manager.edit(this, options);
  }
  async delete() {
    await this.#manager.delete(this);
  }
}
