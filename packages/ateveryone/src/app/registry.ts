import type {
  AutocompleteInteraction,
  ComponentInteraction,
  Interaction,
  ModalInteraction,
} from 'atsomeone';
import { ApplicationCommandType } from 'discord-api-types/v10';
import type { BaseAction } from '../actions/base-action.js';
import { Modal } from '../actions/modal.js';
import { CommandGroup } from '../commands/command-group.js';
import type { Command } from '../commands/command.js';
import type { MessageCommand } from '../commands/message-command.js';
import type { UserCommand } from '../commands/user-command.js';
import type { Middleware } from '../middlewares/middleware.js';

export namespace Registry {
  export type Runnable = Command | UserCommand | MessageCommand;
  export interface Handler {
    command: Runnable;
    // With those of the groups it is in
    middlewares: readonly Middleware.Type[];
  }
}

/** Every command and action an app has, to find the one that was used. */
export class Registry {
  readonly #commands = new Map<string, Registry.Handler>();
  readonly #actions = new Map<string, BaseAction>();

  constructor(commands: readonly (Registry.Runnable | CommandGroup)[]) {
    for (const command of commands) this.#addCommand(command);
  }

  findCommand(interaction: Interaction.Command | AutocompleteInteraction) {
    const { commandName } = interaction;
    if (interaction.isUserCommand() || interaction.isMessageCommand())
      return this.#commands.get(`${interaction.commandType} ${commandName}`);

    const { group, subcommand } = interaction.options;
    const path = [ApplicationCommandType.ChatInput, commandName, group, subcommand];
    return this.#commands.get(path.filter(Boolean).join(' '));
  }

  findAction(interaction: ComponentInteraction | ModalInteraction) {
    const action = this.#actions.get(interaction.customId.split(':', 1)[0]!);
    return action instanceof Modal === interaction.isModal() ? action : undefined;
  }

  // Adding one again does nothing, as more than one thing can send it
  addActions(types: readonly BaseAction.Type[]) {
    for (const type of types) this.#addAction(new type());
  }

  // Each is kept by its type and full name, such as "1 tag roles add"
  #addCommand(
    command: Registry.Runnable | CommandGroup,
    path: readonly string[] = [String(command.type)],
    inherited: readonly Middleware.Type[] = [],
  ) {
    const name = [...path, command.name];
    const middlewares = [...inherited, ...command.middlewares];
    this.addActions(command.actions);

    if (command instanceof CommandGroup) {
      if (name.length > 3)
        throw new Error(`Command group ${command.name} is too deep, as groups only go one deep`);
      for (const type of command.commands) this.#addCommand(new type(), name, middlewares);
      return;
    }

    const key = name.join(' ');
    if (this.#commands.has(key)) throw new Error(`There are two commands named ${command.name}`);

    this.#commands.set(key, { command, middlewares });
  }

  #addAction(action: BaseAction) {
    if (action.id.includes(':')) throw new Error(`Action ${action.id} cannot have a : in its id`);

    const existing = this.#actions.get(action.id);
    if (existing) {
      if (existing.constructor === action.constructor) return;
      throw new Error(`There are two actions with the id ${action.id}`);
    }

    this.#actions.set(action.id, action);
    this.addActions(action.actions);
  }
}
