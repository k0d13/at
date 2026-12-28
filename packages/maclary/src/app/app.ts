import type { Client, Guild, Interaction, Plugin } from 'bitzer';
import type { CommandGroup } from '../commands/command-group.js';
import type { Command } from '../commands/command.js';
import { Registry } from './registry.js';
import { Runner } from './runner.js';

export namespace App {
  export type CommandType = new () => Command | CommandGroup;

  export interface Options {
    // One to share, or how to make one. Workers needs a new one for each request
    client: ClientFor | (() => ClientFor);
    commands: readonly CommandType[];
    // What to do when a precondition says no, such as reply. Needed if anything has preconditions
    denied?: Runner.Denied;
  }

  // A client with a plugin for interactions
  export interface ClientFor extends Pick<Client, 'plugins' | 'fetchApplication'> {
    on: (event: 'interactionCreate', listener: (interaction: Interaction) => unknown) => void;
  }
}

export class App {
  readonly commands: readonly (Command | CommandGroup)[];
  readonly #client: () => App.ClientFor;
  readonly #runner: Runner;
  readonly #attached = new WeakSet<App.ClientFor>();

  constructor({ client, commands, denied }: App.Options) {
    this.commands = commands.map((type) => new type());

    const registry = new Registry(this.commands);
    if (!denied && registry.hasPreconditions)
      throw new Error('An app with preconditions needs denied, to answer when one says no');
    this.#runner = new Runner(registry, denied);

    if (typeof client === 'function') {
      this.#client = () => this.#attach(client());
    } else {
      this.#attach(client);
      this.#client = () => client;
    }
  }

  async fetchApplication() {
    return this.#client().fetchApplication();
  }

  // Every command as Discord is sent it
  describe() {
    return this.commands.map((command) => command.toJSON());
  }

  // Replaces every command the application has everywhere, or the ones it has in one guild
  async register(guild?: Guild.Resolvable) {
    const application = await this.fetchApplication();
    const manager = guild ? application.commandsIn(guild) : application.commands;
    await manager.set(this.describe());
  }

  // For plugins that get requests, such as Interactions
  async handle(request: Request, context: Plugin.RequestContext): Promise<Response> {
    const { plugins } = this.#client();
    if (!plugins.some((plugin) => plugin.handle)) {
      throw new Error('The client has no plugin for requests, such as Interactions');
    }

    const data = await request
      .clone()
      .json()
      .catch(() => undefined);
    if (typeof data !== 'object' || !data) return new Response(null, { status: 400 });

    // It checks who sent the request, so nothing here can be trusted yet
    const plugin = plugins.find((plugin) => plugin.accepts?.(data));

    return plugin?.handle?.(request, context) ?? new Response(null, { status: 400 });
  }

  // As Workers calls it, so an app can be what a worker exports
  readonly fetch = (request: Request, _env: unknown, context: Plugin.RequestContext) => {
    return this.handle(request, context);
  };

  #attach(client: App.ClientFor) {
    // How a client is made can give the same one again, which already has this listener
    if (this.#attached.has(client)) return client;

    this.#attached.add(client);

    client.on('interactionCreate', (interaction) => this.#runner.run(interaction));

    return client;
  }
}
