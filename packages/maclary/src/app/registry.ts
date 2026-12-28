import type {
  AutocompleteInteraction,
  CommandInteraction,
  ComponentInteraction,
  ModalInteraction,
} from 'bitzer';
import type { Action } from '../actions/action.js';
import { Modal } from '../actions/modal.js';
import type { Command } from '../commands/command.js';

// Every command and action an app has, to find the one that was used
export class Registry {
  readonly #commands = new Map<string, Command>();
  readonly #actions = new Map<string, Action>();

  constructor(commands: readonly Command[]) {
    for (const command of commands) this.#addCommand(command);
  }

  get hasPreconditions() {
    const all = [...this.#commands.values(), ...this.#actions.values()];
    return all.some(({ preconditions }) => preconditions.length > 0);
  }

  findCommand(interaction: CommandInteraction | AutocompleteInteraction) {
    return this.#commands.get(interaction.commandName);
  }

  findAction(interaction: ComponentInteraction | ModalInteraction) {
    const action = this.#actions.get(interaction.customId.split(':', 1)[0]!);
    return action instanceof Modal === interaction.isModal() ? action : undefined;
  }

  #addCommand(command: Command) {
    const { name } = command;
    if (this.#commands.has(name)) throw new Error(`There are two commands named ${name}`);

    this.#commands.set(name, command);
    for (const type of command.actions) this.#addAction(new type());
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
