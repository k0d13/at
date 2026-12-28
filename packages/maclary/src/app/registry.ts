import type { CommandInteraction } from 'bitzer';
import type { Command } from '../commands/command.js';

// Every command an app has, to find the one that was used
export class Registry {
  readonly #commands = new Map<string, Command>();

  constructor(commands: readonly Command[]) {
    for (const command of commands) this.#addCommand(command);
  }

  get hasPreconditions() {
    return [...this.#commands.values()].some(({ preconditions }) => preconditions.length > 0);
  }

  findCommand(interaction: CommandInteraction) {
    return this.#commands.get(interaction.commandName);
  }

  #addCommand(command: Command) {
    const { name } = command;
    if (this.#commands.has(name)) throw new Error(`There are two commands named ${name}`);

    this.#commands.set(name, command);
  }
}
