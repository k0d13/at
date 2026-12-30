import type { Interaction } from 'atsomeone';
import { Command } from '../commands/command.js';
import type { Event } from '../events/event.js';
import type { Middleware } from '../middlewares/middleware.js';
import type { Plugin } from './plugin.js';
import type { Registry } from './registry.js';

/** Runs everything an app does, whatever the cause, through every plugin. */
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

  async run(cause: Plugin.Cause, work: () => Promise<void>) {
    await this.#wrap(this.#plugins, work, (plugin, next) => {
      return plugin.prepare ? plugin.prepare(cause, next) : next();
    });
  }

  // Anything not from this app is left for other listeners
  async runInteraction(interaction: Interaction) {
    if (interaction.isCommand()) {
      const handler = this.#registry.findCommand(interaction);
      if (!handler) return;

      const { command, middlewares } = handler;
      // Found by the kind of interaction, so it is always the one the command takes
      const run = () => command['~handle'](interaction as never);
      await this.#runUsed(interaction, command, middlewares, run);
    } else if (interaction.isAutocomplete()) {
      const command = this.#registry.findCommand(interaction)?.command;
      if (!(command instanceof Command)) return;

      await this.run({ interaction }, () => command['~autocomplete'](interaction));
    } else if (interaction.isComponent() || interaction.isModal()) {
      const action = this.#registry.findAction(interaction);
      if (!action) return;

      const run = () => action['~handle'](interaction);
      await this.#runUsed(interaction, action, action.middlewares, run);
    }
  }

  async runEvent(event: Event<any>, args: readonly unknown[]) {
    await this.run({ event }, async () => {
      await event.run(...args);
    });
  }

  async describe(make: () => Plugin.Description) {
    return this.#wrap<Plugin, Plugin.Description>(
      this.#plugins,
      async () => make(),
      (plugin, next) => (plugin.describe ? plugin.describe(next) : next()),
    );
  }

  async #runUsed(
    interaction: Interaction.Repliable,
    target: Middleware.Target,
    middlewares: readonly Middleware.Type[],
    run: () => Promise<void>,
  ) {
    // A command can repeat one from its app or group, to have what it proves
    const types = new Set([...this.#middlewares, ...middlewares]);

    await this.run({ interaction }, () => {
      return this.#wrap([...types], run, async (type, next) => {
        await new type().run(interaction, next, target);
      });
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
