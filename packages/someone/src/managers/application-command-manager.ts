import { Collection } from '@discordjs/collection';
import {
  type APIApplicationCommand,
  ApplicationCommandType,
  type RESTPatchAPIApplicationGuildCommandJSONBody as GuildEdit,
  type RESTPostAPIApplicationCommandsJSONBody,
  type RESTPostAPIApplicationGuildCommandsJSONBody as GuildCommand,
  type Snowflake,
} from 'discord-api-types/v10';
import { MissingGuildError } from '#/errors/missing-guild-error.js';
import { ApplicationCommand } from '#/structures/application-command.js';
import type { Application } from '#/structures/application.js';
import { Base } from '#/structures/base.js';
import { Payload } from '#/utils/payload.js';
import { BaseManager } from './base-manager.js';

/** Manages global commands or commands for one guild. Commands are never cached. */
export class ApplicationCommandManager extends BaseManager {
  readonly #application: Application;

  /** Guild ID for guild-specific commands, or `undefined` for global commands. */
  readonly guildId: Snowflake | undefined;

  constructor(application: Application, guildId?: Snowflake) {
    super(application.client);
    this.#application = application;
    this.guildId = guildId;
  }

  /** Fetches a command by ID. */
  fetch(resolvable: ApplicationCommand.Resolvable): Promise<ApplicationCommand>;
  /** Fetches all commands in this scope. */
  fetch(): Promise<Collection<Snowflake, ApplicationCommand>>;
  async fetch(resolvable?: ApplicationCommand.Resolvable) {
    const { guildId } = this;
    const { id } = this.#application;
    const { applicationCommands } = this.client.api;

    if (resolvable !== undefined) {
      const commandId = Base[' resolveId'](resolvable);
      const data = guildId
        ? await applicationCommands.getGuildCommand(id, guildId, commandId)
        : await applicationCommands.getGlobalCommand(id, commandId);
      return new ApplicationCommand(this.client, data, this);
    }

    // Discord omits localisations unless explicitly requested
    const query = { with_localizations: true };
    const commands = guildId
      ? await applicationCommands.getGuildCommands(id, guildId, query)
      : await applicationCommands.getGlobalCommands(id, query);

    return this.#collect(commands);
  }

  /**
   * Fetches guild-specific permission overrides keyed by command ID. The application ID supplies
   * defaults for commands without their own override.
   *
   * @throws If the manager targets global commands.
   */
  async fetchPermissions() {
    if (!this.guildId)
      throw new MissingGuildError({
        feature: 'Fetching command permissions',
        id: this.#application.id,
      });

    const commands = await this.client.api.applicationCommands //
      .getGuildCommandsPermissions(this.#application.id, this.guildId);
    return new Collection(commands.map(({ id, permissions }) => [id, Payload.read(permissions)]));
  }

  /**
   * Creates a command or replaces the command with the same name and type. Other commands remain
   * unchanged.
   */
  async create(options: ApplicationCommand.Options) {
    const { guildId } = this;
    const { id } = this.#application;
    const { applicationCommands } = this.client.api;

    const body = Payload.write(options);
    const data = guildId
      ? await applicationCommands.createGuildCommand(id, guildId, body as GuildCommand)
      : await applicationCommands.createGlobalCommand(id, body);

    return new ApplicationCommand(this.client, data, this);
  }

  /**
   * Replaces all commands in this scope. Omitted commands are deleted, except for an existing
   * global Entry Point command for Activities.
   */
  async set(options: readonly ApplicationCommand.Options[]) {
    const { guildId } = this;
    const { id } = this.#application;
    const { applicationCommands } = this.client.api;

    const body = options.map((command) => Payload.write(command));
    if (guildId) {
      const commands = await applicationCommands //
        .bulkOverwriteGuildCommands(id, guildId, body as GuildCommand[]);
      return this.#collect(commands);
    }

    const entryPoint = await this.#findEntryPoint(body);
    if (entryPoint) body.push(entryPoint);

    return this.#collect(await applicationCommands.bulkOverwriteGlobalCommands(id, body));
  }

  /** Updates a registered command. */
  async edit(resolvable: ApplicationCommand.Resolvable, options: ApplicationCommand.EditOptions) {
    const { guildId } = this;
    const { id } = this.#application;
    const { applicationCommands } = this.client.api;

    const commandId = Base[' resolveId'](resolvable);
    const body = Payload.write(options);
    const data = guildId
      ? await applicationCommands.editGuildCommand(id, guildId, commandId, body as GuildEdit)
      : await applicationCommands.editGlobalCommand(id, commandId, body);

    return new ApplicationCommand(this.client, data, this);
  }

  /** Deletes a registered command. */
  async delete(resolvable: ApplicationCommand.Resolvable) {
    const { guildId } = this;
    const { id } = this.#application;
    const { applicationCommands } = this.client.api;

    const commandId = Base[' resolveId'](resolvable);
    if (guildId) await applicationCommands.deleteGuildCommand(id, guildId, commandId);
    else await applicationCommands.deleteGlobalCommand(id, commandId);
  }

  // Discord requires a separate delete request for an Activity's entry point. Preserve it during
  // bulk registration unless the app supplies a replacement
  async #findEntryPoint(replacing: readonly RESTPostAPIApplicationCommandsJSONBody[]) {
    const type = ApplicationCommandType.PrimaryEntryPoint;
    if (replacing.some((command) => command.type === type)) return undefined;

    const existing = await this.client.api.applicationCommands //
      .getGlobalCommands(this.#application.id, { with_localizations: true });
    const entryPoint = existing.find((command) => command.type === type);

    return entryPoint as RESTPostAPIApplicationCommandsJSONBody | undefined;
  }

  #collect(commands: readonly APIApplicationCommand[]) {
    return new Collection(
      commands.map((data) => [data.id, new ApplicationCommand(this.client, data, this)]),
    );
  }
}
