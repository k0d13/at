import type { Interaction } from 'atsomeone';
import { Command } from '../commands/command.js';
import type { Middleware } from '../middlewares/middleware.js';
import type { Plugin } from '../plugins/plugin.js';
import type { Registry } from './registry.js';

/** Runs what was used, through every plugin and its middlewares. */
export class Runner {
  readonly #registry: Registry;
  readonly #plugins: readonly Plugin[];
  readonly #middlewares: readonly Middleware.Type[];

  constructor(
    registry: Registry,
    plugins: readonly Plugin[],
    middlewares: readonly Middleware.Type[],
  ) {
    this.#registry = registry;
    this.#plugins = plugins;
    this.#middlewares = middlewares;
  }

  // Anything not from this app is left for other listeners
  async run(interaction: Interaction) {
    if (interaction.isCommand()) {
      const handler = this.#registry.findCommand(interaction);
      if (!handler) return;

      const { command, middlewares } = handler;
      await this.#run(interaction, command, middlewares, () => command['~handle'](interaction));
    } else if (interaction.isAutocomplete()) {
      const command = this.#registry.findCommand(interaction)?.command;
      if (!(command instanceof Command)) return;

      await this.#prepare(interaction, () => command['~autocomplete'](interaction));
    } else if (interaction.isComponent() || interaction.isModal()) {
      const action = this.#registry.findAction(interaction);
      if (!action) return;

      const run = () => action['~handle'](interaction);
      await this.#run(interaction, action, action.middlewares, run);
    }
  }

  async describe(make: () => Plugin.Description) {
    return this.#wrap<Plugin, Plugin.Description>(
      this.#plugins,
      async () => make(),
      (plugin, next) => (plugin.describe ? plugin.describe(next) : next()),
    );
  }

  async #run(
    interaction: Interaction.Repliable,
    target: Middleware.Target,
    middlewares: readonly Middleware.Type[],
    run: () => Promise<void>,
  ) {
    // A command can repeat one from its app or group, to have what it proves
    const types = new Set([...this.#middlewares, ...middlewares]);

    await this.#prepare(interaction, () => {
      return this.#wrap([...types], run, async (type, next) => {
        await new type().run(interaction, next, target);
      });
    });
  }

  async #prepare(interaction: Interaction, run: () => Promise<void>) {
    await this.#wrap(this.#plugins, run, (plugin, next) => {
      return plugin.prepare ? plugin.prepare(interaction, next) : next();
    });
  }

  // Runs something inside of every layer, from the last to the first so that the first is outermost
  async #wrap<Layer, Result>(
    layers: readonly Layer[],
    run: () => Promise<Result>,
    hook: (layer: Layer, next: () => Promise<Result>) => Promise<Result>,
  ) {
    let wrapped = run;
    for (const layer of layers.toReversed()) {
      const next = wrapped;
      wrapped = async () => hook(layer, next);
    }

    return wrapped();
  }
}
