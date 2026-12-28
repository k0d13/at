import type { Interaction, RepliableInteraction } from 'bitzer';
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
      const command = this.#registry.findCommand(interaction);
      if (!command) return;

      if (await this.#allows(command.preconditions, interaction))
        await command['~handle'](interaction);
    } else if (interaction.isAutocomplete()) {
      await this.#registry.findCommand(interaction)?.['~autocomplete'](interaction);
    } else if (interaction.isComponent() || interaction.isModal()) {
      const action = this.#registry.findAction(interaction);
      if (!action) return;

      if (await this.#allows(action.preconditions, interaction))
        await action['~handle'](interaction);
    }
  }

  async #allows(types: readonly Precondition.Type[], interaction: RepliableInteraction) {
    for (const type of types) {
      const precondition = new type();
      if (await precondition.check(interaction)) continue;

      await this.#denied?.(interaction, precondition);
      return false;
    }

    return true;
  }
}
