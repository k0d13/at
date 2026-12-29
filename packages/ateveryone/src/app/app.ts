import type { Client, Guild, Interaction, Plugin } from 'atsomeone';
import { GatewayDispatchEvents } from 'discord-api-types/v10';
import type { CommandGroup } from '../commands/command-group.js';
import type { Event } from '../events/event.js';
import type { Extension } from '../extensions/extension.js';
import type { LinkedRole } from '../linked-roles/linked-role.js';
import type { Middleware } from '../middlewares/middleware.js';
import { Registry } from './registry.js';
import { Runner } from './runner.js';

export namespace App {
  /** What `commands` takes: the class of a command or command group. */
  export type CommandType = new () => Registry.Runnable | CommandGroup;

  /** What an app is made of. */
  export interface Options<Events extends readonly Event.Type[]> {
    /** A client to share, or how to make one. Workers needs a new one for each request */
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
}

/**
 * Runs the commands, actions and events of a bot on an `atsomeone` client.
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
export class App<const Events extends readonly Event.Type[] = []> {
  readonly #types: readonly App.CommandType[];
  readonly #client: () => App.ClientFor<Events>;
  readonly #events: readonly Event.Type[];
  readonly #linkedRole: LinkedRole.Type | undefined;
  readonly #runner: Runner;
  readonly #attached = new WeakSet<App.ClientFor<Events>>();

  constructor({
    client,
    commands,
    events,
    extensions,
    linkedRole,
    middlewares,
  }: App.Options<Events>) {
    this.#types = commands;
    this.#events = events ?? [];
    this.#linkedRole = linkedRole;

    const registry = new Registry(commands.map((type) => new type()));
    this.#runner = new Runner(registry, extensions ?? [], middlewares ?? []);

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
   * Connect the plugins that keep a connection open, such as the gateway.
   *
   * @throws If the client has no such plugin
   */
  async start() {
    const plugins = this.#client().plugins.filter((plugin) => plugin.connect);
    if (!plugins.length) throw new Error('The client has no plugin to connect, such as Gateway');
    await Promise.all(plugins.map((plugin) => plugin.connect?.()));
  }

  /**
   * Answer a request with the plugin that takes it, such as `Interactions`.
   *
   * @returns A 400 response if no plugin takes it, or it has a body that is not a JSON object
   * @throws If the client has no plugin for requests
   */
  async handle(request: Request, context: Plugin.RequestContext): Promise<Response> {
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

    return plugin?.handle?.(request, context) ?? new Response(null, { status: 400 });
  }

  /** `handle` as Workers calls it, so an app can be what a worker exports. */
  readonly fetch = (request: Request, _env: unknown, context: Plugin.RequestContext) => {
    return this.handle(request, context);
  };

  /** Serve `handle` on a Node server, resolving once it is listening. */
  async listen(port: number, host?: string) {
    // Imported this way, bundlers for other hosts do not go looking for it
    const { createServer } = process.getBuiltinModule('node:http');
    const server = createServer(async (req, res) => {
      try {
        const chunks: Uint8Array[] = [];
        for await (const chunk of req) chunks.push(chunk);

        const { method, url, headers } = req;
        const request = new Request(new URL(url!, `http://${headers.host ?? 'localhost'}`), {
          method,
          headers: headers as Record<string, string>,
          // Not even an empty one is allowed for GET
          body: chunks.length ? new Blob(chunks as BlobPart[]) : null,
        });

        const response = await this.handle(request, {
          waitUntil: (work) => void work.catch(console.error),
        });

        res.writeHead(response.status, Object.fromEntries(response.headers));
        res.end(await response.text());
      } catch (error) {
        console.error(error);
        res.writeHead(500).end();
      }
    });

    await new Promise<void>((resolve, reject) => {
      server.once('error', reject).listen(port, host, resolve);
    });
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
      client.on(event.name, (...args) => event.run(...args));
    }

    return client;
  }
}
