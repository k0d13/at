import type { Client, Guild, Interaction } from 'atsomeone';
import { GatewayDispatchEvents } from 'discord-api-types/v10';
import { MissingAppPluginError } from '#/errors/missing-app-plugin-error.js';
import type { CommandGroup } from '../commands/command-group.js';
import type { Event } from '../events/event.js';
import type { LinkedRole } from '../linked-roles/linked-role.js';
import type { Middleware } from '../middlewares/middleware.js';
import type { Plugin } from './plugin.js';
import { Registry } from './registry.js';
import { Runner } from './runner.js';

export namespace App {
  /** Command or command group class accepted by `commands`. */
  export type CommandType = new () => Registry.Runnable | CommandGroup;

  /** Application configuration. */
  export interface Options<Events extends readonly Event.Type[]> {
    /** Shared client or factory that creates a client per request. */
    client: ClientFor<Events> | (() => ClientFor<Events>);
    /** Top-level command and command group classes. */
    commands: readonly CommandType[];
    /** Event handler classes. */
    events?: Events;
    /** App plugins in registration order. The first wraps all subsequent plugins. */
    plugins?: readonly Plugin[];
    /** Linked role requirements available to server admins. */
    linkedRole?: LinkedRole.Type;
    /** Middleware applied before command, group and action middleware. */
    middlewares?: readonly Middleware.Type[];
  }

  /** Client with plugins for interactions and the app's registered events. */
  export interface ClientFor<Events extends readonly Event.Type[]> extends Pick<
    Client,
    'plugins' | 'fetchApplication' | 'connect' | 'destroy' | 'handle'
  > {
    on: (
      event: GatewayDispatchEvents.InteractionCreate | InstanceType<Events[number]>['name'],
      listener: (...args: any[]) => unknown,
    ) => void;
  }
}

/**
 * Routes interactions and events to registered handlers on an `atsomeone` client.
 *
 * @example
 * ```ts
 * export const app = new App({
 *   client: () =>
 *     new Client({
 *       env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
 *       plugins: [new Interactions()],
 *     }),
 *   commands: [Hug],
 * });
 *
 * // In the file that a host runs
 * export default { fetch: (request, env, context) => app.handle(request, context) };
 * ```
 */
export class App<const Events extends readonly Event.Type[] = []> {
  // Hosts without a context keep running after the response. Only errors need handling here
  static readonly #staysOn: Plugin.RequestContext = {
    waitUntil: (work) => void work.catch(console.error),
  };

  readonly #types: readonly App.CommandType[];
  readonly #client: () => App.ClientFor<Events>;
  readonly #events: readonly Event.Type[];
  readonly #plugins: readonly Plugin[];
  readonly #linkedRole: LinkedRole.Type | undefined;
  readonly #registry: Registry;
  readonly #runner: Runner;
  readonly #attached = new WeakSet<App.ClientFor<Events>>();
  // Reuse the connected client across calls and keep it available for teardown
  #connected: App.ClientFor<Events> | undefined;

  constructor({ client, commands, events, plugins, linkedRole, middlewares }: App.Options<Events>) {
    this.#types = commands;
    this.#events = events ?? [];
    this.#plugins = plugins ?? [];
    this.#linkedRole = linkedRole;

    this.#registry = new Registry(commands.map((type) => new type()));
    this.#runner = new Runner(this.#registry, this.#plugins, middlewares ?? []);
    for (const { actions } of this.#plugins) this.#registry.addActions(actions);

    if (typeof client === 'function') {
      this.#client = () => this.#attach(client());
    } else {
      this.#attach(client);
      this.#client = () => client;
    }
  }

  /** Fetches the bot's Discord application. */
  async fetchApplication() {
    return this.#client().fetchApplication();
  }

  /** Returns the registration payload, including plugin changes, without sending it to Discord. */
  async describe(): Promise<Plugin.Description> {
    return this.#runner.describe(() => ({
      commands: this.#types.map((type) => new type().toJSON()),
      linkedRole: this.#linkedRole && new this.#linkedRole().toJSON(),
    }));
  }

  /**
   * Replaces all commands globally or in one guild. Only global registration updates linked role
   * requirements.
   */
  async register(guild?: Guild.Resolvable) {
    const application = await this.fetchApplication();
    const { commands, linkedRole } = await this.describe();

    const manager = guild ? application.commandsIn(guild) : application.commands;
    await manager.set(commands);
    if (linkedRole && !guild) await application.setRoleConnectionMetadata(linkedRole);
  }

  /**
   * Starts persistent client and app plugins, including the gateway and scheduler. Repeated calls
   * are safe.
   *
   * @throws If no plugin supports connections or a plugin fails to connect.
   */
  async connect() {
    const client = (this.#connected ??= this.#client());
    const plugins = this.#plugins.filter((plugin) => plugin.connect);
    const canConnect = client.plugins.some((plugin) => plugin.connect);
    if (!canConnect && !plugins.length)
      throw new MissingAppPluginError({
        method: 'app.connect()',
        plugin: 'Gateway or Schedule',
        installed: [...client.plugins, ...this.#plugins].map((plugin) => plugin.constructor.name),
      });

    if (canConnect) await client.connect();
    await Promise.all(plugins.map((plugin) => plugin.connect?.(this.#contextFor(client))));
  }

  /** Stops the connections and background work started by `connect`. */
  async destroy() {
    const client = this.#connected;
    if (!client) return;

    this.#connected = undefined;
    await Promise.all(this.#plugins.map((plugin) => plugin.destroy?.()));
    await client.destroy();
  }

  /**
   * Routes an HTTP request to a matching client plugin. Serverless hosts should provide `context`
   * to keep background work running after the response.
   *
   * @returns The plugin response, HTTP 400 for an unmatched request or invalid JSON object, or HTTP
   *   500 if a handler failed and `Client.Events.Error` reported it.
   * @throws If the client has no HTTP plugin, or a handler fails and `Client.Events.Error` has no
   *   listeners.
   */
  async handle(request: Request, context: Plugin.RequestContext = App.#staysOn): Promise<Response> {
    return this.#client().handle(request, context);
  }

  /**
   * Runs due work and waits for app plugins to finish. Serverless hosts typically call this once a
   * minute. Failed tasks emit `Client.Events.Error`. No polling occurs between calls.
   *
   * @throws If no app plugin supports `tick` or a plugin fails.
   */
  async tick(context: Plugin.RequestContext = App.#staysOn) {
    const plugins = this.#plugins.filter((plugin) => plugin.tick);
    if (!plugins.length)
      throw new MissingAppPluginError({
        method: 'app.tick()',
        plugin: 'Schedule',
        installed: this.#plugins.map((plugin) => plugin.constructor.name),
      });

    const tickContext: Plugin.TickContext = {
      ...this.#contextFor(this.#client()),
      waitUntil: (work) => context.waitUntil(work),
    };
    await Promise.all(plugins.map((plugin) => plugin.tick?.(tickContext)));
  }

  #contextFor(client: App.ClientFor<Events>): Plugin.Context {
    return {
      client: client as Client,
      run: (cause, work) => this.#runner.run(cause, work),
    };
  }

  #attach(client: App.ClientFor<Events>) {
    // A client factory can return a client that already has these listeners
    if (this.#attached.has(client)) return client;

    this.#attached.add(client);

    client.on(GatewayDispatchEvents.InteractionCreate, (interaction: Interaction) =>
      this.#runner.runInteraction(interaction),
    );
    for (const type of this.#events) {
      const event = new type(client);
      this.#registry.addActions(event.actions);
      client.on(event.name, (...args) => this.#runner.runEvent(event, args));
    }

    return client;
  }
}
