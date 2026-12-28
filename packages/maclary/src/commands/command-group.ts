import {
  ApplicationCommandOptionType,
  ApplicationCommandType,
  type RESTPostAPIChatInputApplicationCommandsJSONBody,
} from 'discord-api-types/v10';
import { BaseCommand } from './base-command.js';
import type { Command } from './command.js';

export namespace CommandGroup {
  export type Child = new () => Command | CommandGroup;
}

// Its preconditions are checked before those of the command inside that was used
export abstract class CommandGroup extends BaseCommand {
  readonly type = ApplicationCommandType.ChatInput;
  abstract readonly description: string;
  // These can be groups too, but only one deep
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
      ...this['~settings'],
    };
  }
}
