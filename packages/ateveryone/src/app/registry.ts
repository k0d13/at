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
    // Includes middleware inherited from parent groups
    middlewares: readonly Middleware.Type[];
  }
}

/** Looks up registered commands and actions for incoming interactions. */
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

  // Several handlers can send the same action, so registration is idempotent
  addActions(types: readonly BaseAction.Type[]) {
    for (const type of types) this.#addAction(new type());
  }

  // Index commands by type and full path, for example "1 tag roles add"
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
        throw new Error(
          `Command group "${name.slice(1).join(' ')}" exceeds the limit of one nested group`,
        );
      for (const type of command.commands) this.#addCommand(new type(), name, middlewares);
      return;
    }

    const key = name.join(' ');
    if (this.#commands.has(key)) throw new Error(`Duplicate command "${name.slice(1).join(' ')}"`);

    this.#commands.set(key, { command, middlewares });
  }

  #addAction(action: BaseAction) {
    if (action.id.includes(':')) throw new Error(`Action ID "${action.id}" cannot contain a colon`);

    const existing = this.#actions.get(action.id);
    if (existing) {
      if (existing.constructor === action.constructor) return;
      throw new Error(`Duplicate action ID "${action.id}"`);
    }

    this.#actions.set(action.id, action);
    this.addActions(action.actions);
  }
}
