import { Collection } from '@discordjs/collection';
import {
  type APIApplicationCommand,
  ApplicationCommandType,
  type RESTPatchAPIApplicationGuildCommandJSONBody as GuildEdit,
  type RESTPostAPIApplicationCommandsJSONBody,
  type RESTPostAPIApplicationGuildCommandsJSONBody as GuildCommand,
  type Snowflake,
} from 'discord-api-types/v10';
import { ApplicationCommand } from '#/structures/application-command.js';
import type { Application } from '#/structures/application.js';
import { Base } from '#/structures/base.js';
import { Payload } from '#/utils/payload.js';
import { BaseManager } from './base-manager.js';

export class ApplicationCommandManager extends BaseManager<ApplicationCommand, ApplicationCommand> {
  readonly #application: Application;
  readonly guildId: Snowflake | undefined;

  constructor(application: Application, guildId?: Snowflake) {
    super(application.client);
    this.#application = application;
    this.guildId = guildId;
  }

  '~idOf'(data: APIApplicationCommand) {
    return data.id;
  }
  '~create'(data: APIApplicationCommand) {
    return new ApplicationCommand(this.client, data, this);
  }

  fetch(resolvable: ApplicationCommand.Resolvable): Promise<ApplicationCommand>;
  fetch(): Promise<Collection<Snowflake, ApplicationCommand>>;
  async fetch(resolvable?: ApplicationCommand.Resolvable) {
    const { guildId } = this;
    const { id } = this.#application;
    const { applicationCommands } = this.client.api;

    if (resolvable !== undefined) {
      const commandId = Base['~resolveId'](resolvable);
      const data = guildId
        ? await applicationCommands.getGuildCommand(id, guildId, commandId)
        : await applicationCommands.getGlobalCommand(id, commandId);
      return this['~add'](data);
    }

    const commands = guildId
      ? await applicationCommands.getGuildCommands(id, guildId)
      : await applicationCommands.getGlobalCommands(id);

    return this.#collect(commands);
  }

  // Replaces a command of the same name and type, and leaves the rest alone
  async create(options: ApplicationCommand.Options) {
    const { guildId } = this;
    const { id } = this.#application;
    const { applicationCommands } = this.client.api;

    const body = Payload.write(options);
    const data = guildId
      ? await applicationCommands.createGuildCommand(id, guildId, body as GuildCommand)
      : await applicationCommands.createGlobalCommand(id, body);

    return this['~add'](data);
  }

  // Replaces every command, so any not given are deleted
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

  async edit(resolvable: ApplicationCommand.Resolvable, options: ApplicationCommand.EditOptions) {
    const { guildId } = this;
    const { id } = this.#application;
    const { applicationCommands } = this.client.api;

    const commandId = Base['~resolveId'](resolvable);
    const body = Payload.write(options);
    const data = guildId
      ? await applicationCommands.editGuildCommand(id, guildId, commandId, body as GuildEdit)
      : await applicationCommands.editGlobalCommand(id, commandId, body);

    return this['~add'](data);
  }

  async delete(resolvable: ApplicationCommand.Resolvable) {
    const { guildId } = this;
    const { id } = this.#application;
    const { applicationCommands } = this.client.api;

    const commandId = Base['~resolveId'](resolvable);
    if (guildId) await applicationCommands.deleteGuildCommand(id, guildId, commandId);
    else await applicationCommands.deleteGlobalCommand(id, commandId);
    this['~remove'](commandId);
  }

  // The Entry Point command of an app with Activities, which Discord only lets be deleted by itself.
  // So if it is not being replaced, it has to be sent back as it is
  async #findEntryPoint(replacing: readonly RESTPostAPIApplicationCommandsJSONBody[]) {
    const type = ApplicationCommandType.PrimaryEntryPoint;
    if (replacing.some((command) => command.type === type)) return undefined;

    const existing = await this.client.api.applicationCommands //
      .getGlobalCommands(this.#application.id, { with_localizations: true });
    const entryPoint = existing.find((command) => command.type === type);

    return entryPoint as RESTPostAPIApplicationCommandsJSONBody | undefined;
  }

  #collect(commands: readonly APIApplicationCommand[]) {
    return new Collection(commands.map((data) => [data.id, this['~add'](data)]));
  }
}
