import type { Client, Guild, Interaction, Plugin } from 'atsomeone';
import { GatewayDispatchEvents } from 'discord-api-types/v10';
import type { CommandGroup } from '../commands/command-group.js';
import type { Event } from '../events/event.js';
import type { Extension } from '../extensions/extension.js';
import type { LinkedRole } from '../linked-roles/linked-role.js';
import type { Middleware } from '../middlewares/middleware.js';
import type { Task } from '../tasks/task.js';
import { Registry } from './registry.js';
import { Runner } from './runner.js';
import { Scheduler } from './scheduler.js';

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
    extensions?: readonly Extension[];
    /** What servers can ask of people for a linked role */
    linkedRole?: LinkedRole.Type;
    /** Run around every command and action, before any of their own */
    middlewares?: readonly Middleware.Type[];
    /** What to run on a schedule */
    tasks?: readonly Task.Type[];
  }

  /** A client with plugins for interactions and each event. */
  export interface ClientFor<Events extends readonly Event.Type[]> extends Pick<
    Client,
    'plugins' | 'fetchApplication'
  > {
    on: (
      event: GatewayDispatchEvents.InteractionCreate | InstanceType<Events[number]>['name'],
      listener: (...args: any[]) => unknown,
    ) => void;
  }

  /** What hosts call on the default export of a file. Some give an `env` before the `context`. */
  export interface DefaultExport {
    /** Answer a request */
    fetch: {
      (request: Request, context?: Plugin.RequestContext): Promise<Response>;
      (request: Request, env: unknown, context: Plugin.RequestContext): Promise<Response>;
    };
    /** Do what is due on a schedule */
    scheduled: {
      (controller: { cron: string }, context?: Plugin.RequestContext): Promise<void>;
      (controller: { cron: string }, env: unknown, context: Plugin.RequestContext): Promise<void>;
    };
  }
}

/**
 * Runs the commands, actions, events and tasks of a bot on an `atsomeone` client.
 *
 * @example
 * ```ts
 * export default new App({
 *   client: () =>
 *     new Client({
 *       env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
 *       plugins: [new Interactions()],
 *     }),
 *   commands: [Hug],
 * });
 * ```
 */
export class App<const Events extends readonly Event.Type[] = []> implements App.DefaultExport {
  readonly #types: readonly App.CommandType[];
  readonly #client: () => App.ClientFor<Events>;
  readonly #events: readonly Event.Type[];
  readonly #linkedRole: LinkedRole.Type | undefined;
  readonly #registry: Registry;
  readonly #runner: Runner;
  readonly #scheduler: Scheduler;
  readonly #attached = new WeakSet<App.ClientFor<Events>>();

  constructor({
    client,
    commands,
    events,
    extensions,
    linkedRole,
    middlewares,
    tasks,
  }: App.Options<Events>) {
    this.#types = commands;
    this.#events = events ?? [];
    this.#linkedRole = linkedRole;

    this.#registry = new Registry(commands.map((type) => new type()));
    this.#runner = new Runner(this.#registry, extensions ?? [], middlewares ?? []);
    this.#scheduler = new Scheduler(tasks ?? []);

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

  /** Get everything Discord is sent to register the app, with what extensions add. */
  async describe(): Promise<Extension.Description> {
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
   * Connect the plugins that keep a connection open, such as the gateway, and run tasks on time.
   *
   * @throws If there is no such plugin or task
   */
  async start() {
    const client = this.#client();
    const plugins = client.plugins.filter((plugin) => plugin.connect);
    if (!plugins.length && this.#scheduler.isEmpty) {
      throw new Error('The app has no tasks, and no plugin to connect, such as Gateway');
    }

    await Promise.all(plugins.map((plugin) => plugin.connect?.()));

    this.#scheduler.start(client);
  }

  /**
   * Answer a request with the plugin that takes it, such as `Interactions`.
   *
   * Serverless hosts need `context`, or they cut off work that is not done by the response.
   *
   * @returns A 400 response if no plugin takes it, or it has a body that is not a JSON object
   * @throws If the client has no plugin for requests
   */
  readonly fetch: App.DefaultExport['fetch'] = async (
    request: Request,
    envOrContext?: unknown,
    context?: Plugin.RequestContext,
  ) => {
    const { plugins } = this.#client();
    if (!plugins.some((plugin) => plugin.handle)) {
      throw new Error('The client has no plugin for requests, such as Interactions');
    }

    const data = request.body
      ? await request
          .clone()
          .json()
          .catch(() => undefined)
      : {};
    if (typeof data !== 'object' || !data) return new Response(null, { status: 400 });

    // It checks who sent the request, so nothing here can be trusted yet
    const plugin = plugins.find((plugin) => plugin.accepts?.(data, request));
    if (!plugin?.handle) return new Response(null, { status: 400 });

    return plugin.handle(request, this.#contextOf(envOrContext, context));
  };

  /**
   * Run the tasks with a schedule, for hosts that keep time themselves.
   *
   * @throws If no task has it
   */
  readonly scheduled: App.DefaultExport['scheduled'] = async (
    { cron }: { cron: string },
    envOrContext?: unknown,
    context?: Plugin.RequestContext,
  ) => {
    this.#scheduler.run(this.#client(), cron, this.#contextOf(envOrContext, context));
  };

  // For deploy, to compare with what the host has
  get '~schedules'() {
    return this.#scheduler.tasks(this.#client()).map((task) => task.schedule);
  }

  // A host that gives none stays on after the response, so only errors need catching
  #contextOf(envOrContext: unknown, context?: Plugin.RequestContext): Plugin.RequestContext {
    if (context) return context;

    const given = envOrContext as Partial<Plugin.RequestContext> | undefined;
    if (typeof given?.waitUntil === 'function') return given as Plugin.RequestContext;

    return { waitUntil: (work) => void work.catch(console.error) };
  }

  #attach(client: App.ClientFor<Events>) {
    // How a client is made can give the same one again, which already has these listeners
    if (this.#attached.has(client)) return client;

    this.#attached.add(client);

    client.on(GatewayDispatchEvents.InteractionCreate, (interaction: Interaction) =>
      this.#runner.run(interaction),
    );
    for (const type of this.#events) {
      const event = new type(client);
      this.#registry.addActions(event.actions);
      client.on(event.name, (...args) => event.run(...args));
    }
    for (const task of this.#scheduler.tasks(client)) this.#registry.addActions(task.actions);

    return client;
  }
}
