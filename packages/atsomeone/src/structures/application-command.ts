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
  /** A command, or its id. */
  export type Resolvable = Snowflake | ApplicationCommand;

  /** What a new command is made from. */
  export type Options = Payload.Write<RESTPostAPIApplicationCommandsJSONBody>;

  /** What can be changed about a command. */
  export type EditOptions = Payload.Write<RESTPatchAPIApplicationCommandJSONBody>;
}

/** A command as it is registered with Discord. */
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

  /** Its name in other languages, by locale. */
  get nameLocalizations() {
    return this['~data'].name_localizations ?? {};
  }

  /** Empty for a user or message command. */
  get description() {
    return this['~data'].description;
  }

  /** Its description in other languages, by locale. */
  get descriptionLocalizations() {
    return this['~data'].description_localizations ?? {};
  }

  get options() {
    return Payload.read(this['~data'].options ?? []);
  }

  /** Undefined for a global command. */
  get guildId() {
    return this['~data'].guild_id;
  }

  get defaultMemberPermissions() {
    const permissions = this['~data'].default_member_permissions;
    return permissions ? new PermissionsBitField(BigInt(permissions)) : undefined;
  }

  /** Where it can be used. Undefined for everywhere, and for a command of one guild. */
  get contexts() {
    return this['~data'].contexts ?? undefined;
  }

  /** Whether servers, users or both can install it. Only means something for a global command. */
  get integrationTypes() {
    return this['~data'].integration_types ?? [];
  }

  /** Whether it is only for adults. */
  get nsfw() {
    return this['~data'].nsfw ?? false;
  }

  /** Fetch the command again. */
  async fetch() {
    return this.#manager.fetch(this);
  }

  /** Change the command. */
  async edit(options: ApplicationCommand.EditOptions) {
    return this.#manager.edit(this, options);
  }

  /** Delete the command. */
  async delete() {
    await this.#manager.delete(this);
  }
}
