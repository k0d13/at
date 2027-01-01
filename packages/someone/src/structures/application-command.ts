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
  /** Application command or command ID. */
  export type Resolvable = Snowflake | ApplicationCommand;

  /** Command definition for registration. */
  export type Options = Payload.Write<RESTPostAPIApplicationCommandsJSONBody>;

  /** Editable command properties. */
  export type EditOptions = Payload.Write<RESTPatchAPIApplicationCommandJSONBody>;
}

/** A command registered with Discord. */
export class ApplicationCommand extends BaseSnowflake<APIApplicationCommand> {
  readonly #manager: ApplicationCommandManager;

  constructor(client: Client, data: APIApplicationCommand, manager: ApplicationCommandManager) {
    super(client, data);
    this.#manager = manager;
  }

  // Only chat input commands support mentions. Commands with subcommands require a subcommand path
  override toString() {
    return `</${this.name}:${this.id}>`;
  }

  get applicationId() {
    return this['~data'].application_id;
  }

  /** Changes when Discord makes a substantial update to the command. */
  get version() {
    return this['~data'].version;
  }

  /** How a primary entry point command launches its Activity. */
  get handler() {
    return this['~data'].handler;
  }

  get type() {
    return this['~data'].type;
  }
  get name() {
    return this['~data'].name;
  }

  /** Localised command names keyed by locale. */
  get nameLocalizations() {
    return this['~data'].name_localizations ?? {};
  }

  /** Command description. Empty for user and message context menus. */
  get description() {
    return this['~data'].description;
  }

  /** Localised command descriptions keyed by locale. */
  get descriptionLocalizations() {
    return this['~data'].description_localizations ?? {};
  }

  get nameLocalized() {
    return this['~data'].name_localized;
  }

  get descriptionLocalized() {
    return this['~data'].description_localized;
  }

  get options() {
    return Payload.read(this['~data'].options ?? []);
  }

  /** Guild ID for a guild command, or `undefined` for a global command. */
  get guildId() {
    return this['~data'].guild_id;
  }

  get defaultMemberPermissions() {
    const permissions = this['~data'].default_member_permissions;
    return permissions ? new PermissionsBitField(BigInt(permissions)) : undefined;
  }

  /**
   * Available interaction contexts. Undefined for guild commands and unrestricted global commands.
   */
  get contexts() {
    return this['~data'].contexts ?? undefined;
  }

  /** Supported installation types for a global command, including guild and user installs. */
  get integrationTypes() {
    return this['~data'].integration_types ?? [];
  }

  /** Whether the command is age-restricted. */
  get nsfw() {
    return this['~data'].nsfw ?? false;
  }

  /** Fetches the current command definition from Discord. */
  async fetch() {
    return this.#manager.fetch(this);
  }

  /** Updates the command. */
  async edit(options: ApplicationCommand.EditOptions) {
    return this.#manager.edit(this, options);
  }

  /** Deletes the command. */
  async delete() {
    await this.#manager.delete(this);
  }
}
