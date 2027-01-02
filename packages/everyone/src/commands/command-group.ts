import {
  ApplicationCommandOptionType,
  ApplicationCommandType,
  type RESTPostAPIChatInputApplicationCommandsJSONBody,
} from 'discord-api-types/v10';
import { BaseCommand } from './base-command.js';
import type { Command } from './command.js';

export namespace CommandGroup {
  /** Chat input command or nested group class accepted by a command group. */
  export type Child = new () => Command | CommandGroup;
}

/**
 * A group of slash subcommands. Group middleware runs before the selected subcommand's middleware.
 *
 * @example
 * ```ts
 * class Tag extends CommandGroup {
 *   name = 'tag';
 *   description = 'Manage tags';
 *   commands = [TagShow, TagCreate];
 * }
 * ```
 */
export abstract class CommandGroup extends BaseCommand {
  readonly type = ApplicationCommandType.ChatInput;
  abstract readonly description: string;

  /** Subcommands and groups. Discord allows one level of nested groups. */
  abstract readonly commands: readonly CommandGroup.Child[];

  toJSON(): RESTPostAPIChatInputApplicationCommandsJSONBody {
    const options = this.commands.map((type) => {
      const command = new type();
      const {
        default_member_permissions: _permissions,
        contexts: _contexts,
        integration_types: _integrationTypes,
        nsfw: _nsfw,
        ...body
      } = command.toJSON();
      const isGroup = command instanceof CommandGroup;
      return {
        ...body,
        type: isGroup
          ? ApplicationCommandOptionType.SubcommandGroup
          : ApplicationCommandOptionType.Subcommand,
      };
    });

    return {
      type: this.type,
      name: this.name,
      description: this.description,
      options: options as RESTPostAPIChatInputApplicationCommandsJSONBody['options'],
      ...this[' settings'],
    };
  }
}
