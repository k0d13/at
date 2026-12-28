import type {
  AutocompleteInteraction,
  CommandInteraction,
  ComponentInteraction,
  ModalInteraction,
} from 'bitzer';
import type { Action } from '../actions/action.js';
import { Modal } from '../actions/modal.js';
import { CommandGroup } from '../commands/command-group.js';
import type { Command } from '../commands/command.js';
import type { Precondition } from '../preconditions/precondition.js';

export namespace Registry {
  export interface Handler {
    command: Command;
    // With those of the groups it is in
    preconditions: readonly Precondition.Type[];
  }
}

// Every command and action an app has, to find the one that was used
export class Registry {
  readonly #commands = new Map<string, Registry.Handler>();
  readonly #actions = new Map<string, Action>();

  constructor(commands: readonly (Command | CommandGroup)[]) {
    for (const command of commands) this.#addCommand(command);
  }

  get hasPreconditions() {
    const all = [...this.#commands.values(), ...this.#actions.values()];
    return all.some(({ preconditions }) => preconditions.length > 0);
  }

  findCommand(interaction: CommandInteraction | AutocompleteInteraction) {
    const { commandName, options } = interaction;
    const path = [commandName, options.group, options.subcommand];
    return this.#commands.get(path.filter(Boolean).join(' '));
  }

  findAction(interaction: ComponentInteraction | ModalInteraction) {
    const action = this.#actions.get(interaction.customId.split(':', 1)[0]!);
    return action instanceof Modal === interaction.isModal() ? action : undefined;
  }

  // Each is kept by its full name, such as "tag roles add"
  #addCommand(
    command: Command | CommandGroup,
    path: readonly string[] = [],
    inherited: readonly Precondition.Type[] = [],
  ) {
    const name = [...path, command.name];
    const preconditions = [...inherited, ...command.preconditions];
    for (const type of command.actions) this.#addAction(new type());

    if (command instanceof CommandGroup) {
      if (name.length > 2)
        throw new Error(`Command group ${command.name} is too deep, as groups only go one deep`);
      for (const type of command.commands) this.#addCommand(new type(), name, preconditions);
      return;
    }

    const key = name.join(' ');
    if (this.#commands.has(key)) throw new Error(`There are two commands named ${command.name}`);

    this.#commands.set(key, { command, preconditions });
  }

  #addAction(action: Action) {
    if (action.id.includes(':')) throw new Error(`Action ${action.id} cannot have a : in its id`);

    const existing = this.#actions.get(action.id);
    if (existing) {
      // More than one thing can send the same action
      if (existing.constructor === action.constructor) return;
      throw new Error(`There are two actions with the id ${action.id}`);
    }

    this.#actions.set(action.id, action);
    for (const type of action.actions) this.#addAction(new type());
  }
}
