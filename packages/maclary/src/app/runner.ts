import type { Interaction, RepliableInteraction } from 'bitzer';
import { Command } from '../commands/command.js';
import type { Extension } from '../extensions/extension.js';
import type { Precondition } from '../preconditions/precondition.js';
import type { Registry } from './registry.js';

export namespace Runner {
  export type Denied = (interaction: RepliableInteraction, by: Precondition<any>) => unknown;
}

// Runs what was used, through its preconditions and every extension
export class Runner {
  readonly #registry: Registry;
  readonly #extensions: readonly Extension[];
  readonly #denied: Runner.Denied | undefined;

  constructor(registry: Registry, extensions: readonly Extension[], denied?: Runner.Denied) {
    this.#registry = registry;
    this.#extensions = extensions;
    this.#denied = denied;
  }

  // Anything not from this app is left for other listeners
  async run(interaction: Interaction) {
    if (interaction.isCommand()) {
      const handler = this.#registry.findCommand(interaction);
      if (!handler) return;

      const { command, preconditions } = handler;
      await this.#run(interaction, command, preconditions, () => command['~handle'](interaction));
    } else if (interaction.isAutocomplete()) {
      const command = this.#registry.findCommand(interaction)?.command;
      if (!(command instanceof Command)) return;

      await this.#prepare(interaction, () => command['~autocomplete'](interaction));
    } else if (interaction.isComponent() || interaction.isModal()) {
      const action = this.#registry.findAction(interaction);
      if (!action) return;

      const run = () => action['~handle'](interaction);
      await this.#run(interaction, action, action.preconditions, run);
    }
  }

  async describe(make: () => Extension.Body) {
    return this.#wrap<Extension.Body>(
      async () => make(),
      (extension, next) => (extension.describe ? extension.describe(next) : next()),
    );
  }

  async #run(
    interaction: RepliableInteraction,
    target: Extension.Target,
    preconditions: readonly Precondition.Type[],
    run: () => Promise<void>,
  ) {
    await this.#prepare(interaction, async () => {
      if (!(await this.#allows(preconditions, interaction))) return;

      await this.#wrap(run, (extension, next) => {
        return extension.wrap ? extension.wrap(interaction, target, next) : next();
      });
    });
  }

  async #prepare(interaction: Interaction, run: () => Promise<void>) {
    await this.#wrap(run, (extension, next) => {
      return extension.prepare ? extension.prepare(interaction, next) : next();
    });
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

  // Runs something inside of every extension, from the last to the first so that the first is outermost
  async #wrap<T>(
    run: () => Promise<T>,
    hook: (extension: Extension, next: () => Promise<T>) => Promise<T>,
  ) {
    let wrapped = run;
    for (const extension of this.#extensions.toReversed()) {
      const next = wrapped;
      wrapped = async () => hook(extension, next);
    }

    return wrapped();
  }
}
