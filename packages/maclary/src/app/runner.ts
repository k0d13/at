import type { Interaction, RepliableInteraction } from 'bitzer';
import { Command } from '../commands/command.js';
import type { Precondition } from '../preconditions/precondition.js';
import type { Registry } from './registry.js';

export namespace Runner {
  export type Denied = (interaction: RepliableInteraction, by: Precondition<any>) => unknown;
}

// Runs what was used, if its preconditions pass
export class Runner {
  readonly #registry: Registry;
  readonly #denied: Runner.Denied | undefined;

  constructor(registry: Registry, denied?: Runner.Denied) {
    this.#registry = registry;
    this.#denied = denied;
  }

  // Anything not from this app is left for other listeners
  async run(interaction: Interaction) {
    if (interaction.isCommand()) {
      const handler = this.#registry.findCommand(interaction);
      if (!handler) return;

      const { command, preconditions } = handler;
      if (await this.#allows(preconditions, interaction)) await command['~handle'](interaction);
    } else if (interaction.isAutocomplete()) {
      const command = this.#registry.findCommand(interaction)?.command;
      if (command instanceof Command) await command['~autocomplete'](interaction);
    } else if (interaction.isComponent() || interaction.isModal()) {
      const action = this.#registry.findAction(interaction);
      if (!action) return;

      if (await this.#allows(action.preconditions, interaction))
        await action['~handle'](interaction);
    }
  }

  async #allows(types: readonly Precondition.Type[], interaction: RepliableInteraction) {
    // A command can repeat one from its group, to have what it proves
    for (const type of new Set(types)) {
      const precondition = new type();
      if (await precondition.check(interaction)) continue;

      await this.#denied?.(interaction, precondition);
      return false;
    }

    return true;
  }
}
