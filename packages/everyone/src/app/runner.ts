import type { Interaction } from 'atsomeone';
import { Command } from '../commands/command.js';
import type { Event } from '../events/event.js';
import type { Middleware } from '../middlewares/middleware.js';
import type { Plugin } from './plugin.js';
import type { Registry } from './registry.js';

/** Runs handlers through the app's plugin hooks. */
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
      return plugin.run ? plugin.run(cause, next) : next();
    });
  }

  // Leave unrelated interactions for other listeners
  async runInteraction(interaction: Interaction) {
    if (interaction.isCommand()) {
      const handler = this.#registry.findCommand(interaction);
      if (!handler) return;

      const { command, middlewares } = handler;
      // Dispatch already matched the interaction type to the command
      const run = () => command['~handle'](interaction as never);
      await this.#runUsed(interaction, command, middlewares, run);
    } else if (interaction.isAutocomplete()) {
      const command = this.#registry.findCommand(interaction)?.command;
      if (!(command instanceof Command)) return;

      await this.run({ interaction }, () => command['~autocomplete'](interaction));
    } else if (interaction.isMessageComponent() || interaction.isModalSubmit()) {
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
    // A command can repeat inherited middleware for type narrowing. Run each class once
    const types = new Set([...this.#middlewares, ...middlewares]);

    await this.run({ interaction }, () => {
      return this.#wrap([...types], run, async (type, next) => {
        await new type().run(interaction, next, target);
      });
    });
  }

  // Wrap from right to left so the first middleware runs outermost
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
