import type { Client, Guild, Interaction } from 'atsomeone';
import { GatewayDispatchEvents } from 'discord-api-types/v10';
import type { CommandGroup } from '../commands/command-group.js';
import type { Event } from '../events/event.js';
import type { LinkedRole } from '../linked-roles/linked-role.js';
import type { Middleware } from '../middlewares/middleware.js';
import type { Plugin } from './plugin.js';
import { Registry } from './registry.js';
import { Runner } from './runner.js';

export namespace App {
  /** What `commands` takes: the class of a command or command group. */
  export type CommandType = new () => Registry.Runnable | CommandGroup;

  /** What an app is made of. */
  export interface Options<Events extends readonly Event.Type[]> {
    /** A client to share, or how to make one. Some hosts need a new one for each request */
    client: ClientFor<Events> | (() => ClientFor<Events>);
    /** Every command and command group of the app */
    commands: readonly CommandType[];
    /** Events to listen for */
    events?: Events;
    /** The first is the outermost, so it runs before the others and finishes after them */
    plugins?: readonly Plugin[];
    /** What servers can ask of people for a linked role */
    linkedRole?: LinkedRole.Type;
    /** Run around every command and action, before any of their own */
    middlewares?: readonly Middleware.Type[];
  }

  /** A client with plugins for interactions and each event. */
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
 * Runs the commands, actions and events of a bot on an `atsomeone` client.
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
  // A host that gives no context stays on after the response, so only errors need catching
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
  // Kept so that connecting again does not make another, and to have something to destroy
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

  /** Fetch the application of the bot. */
  async fetchApplication() {
    return this.#client().fetchApplication();
  }

  /** Get everything Discord is sent to register the app, with what its plugins add. */
  async describe(): Promise<Plugin.Description> {
    return this.#runner.describe(() => ({
      commands: this.#types.map((type) => new type().toJSON()),
      linkedRole: this.#linkedRole && new this.#linkedRole().toJSON(),
    }));
  }

  /**
   * Replace what the application has registered everywhere, or the commands it has in one guild.
   *
   * Discord only takes a linked role everywhere.
   */
  async register(guild?: Guild.Resolvable) {
    const application = await this.fetchApplication();
    const { commands, linkedRole } = await this.describe();

    const manager = guild ? application.commandsIn(guild) : application.commands;
    await manager.set(commands);
    if (linkedRole && !guild) await application.setRoleConnectionMetadata(linkedRole);
  }

  /**
   * Connect everything that keeps going by itself, such as the gateway, or a schedule.
   *
   * For a process that stays on. Calling it again is safe, which some hosts need to stay awake.
   *
   * @throws If no plugin of the client or app has anything to connect, or one cannot
   */
  async connect() {
    const client = (this.#connected ??= this.#client());
    const plugins = this.#plugins.filter((plugin) => plugin.connect);
    const canConnect = client.plugins.some((plugin) => plugin.connect);
    if (!canConnect && !plugins.length)
      throw new Error('The app has nothing to connect, such as Gateway or Schedule');

    if (canConnect) await client.connect();
    await Promise.all(plugins.map((plugin) => plugin.connect?.(this.#contextFor(client))));
  }

  /** Close what `connect` opened. */
  async destroy() {
    const client = this.#connected;
    if (!client) return;

    this.#connected = undefined;
    await Promise.all(this.#plugins.map((plugin) => plugin.destroy?.()));
    await client.destroy();
  }

  /**
   * Answer a request with the plugin that takes it, such as `Interactions`.
   *
   * Serverless hosts need `context`, or they cut off work that is not done by the response.
   *
   * @returns A 400 response if no plugin takes it, or it has a body that is not a JSON object
   * @throws If the client has no plugin for requests
   */
  async handle(request: Request, context: Plugin.RequestContext = App.#staysOn): Promise<Response> {
    return this.#client().handle(request, context);
  }

  /**
   * Do what is due by now, for a host that calls this now and then instead of staying on.
   *
   * It is done once all of that is. Every minute is best, as nothing is done between calls.
   *
   * @throws If no plugin of the app has anything to do, or one cannot
   */
  async tick(context: Plugin.RequestContext = App.#staysOn) {
    const plugins = this.#plugins.filter((plugin) => plugin.tick);
    if (!plugins.length)
      throw new Error('The app has nothing to do at a time, so add a plugin such as Schedule');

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
    // How a client is made can give the same one again, which already has these listeners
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
