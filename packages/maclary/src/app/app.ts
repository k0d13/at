import type { Client, Guild, Interaction, Plugin } from 'bitzer';
import type { CommandGroup } from '../commands/command-group.js';
import type { Event } from '../events/event.js';
import type { Extension } from '../extensions/extension.js';
import { Registry } from './registry.js';
import { Runner } from './runner.js';

export namespace App {
  export type CommandType = new () => Registry.Runnable | CommandGroup;

  export interface Options<E extends readonly Event.Type[]> {
    // One to share, or how to make one. Workers needs a new one for each request
    client: ClientFor<E> | (() => ClientFor<E>);
    commands: readonly CommandType[];
    events?: E;
    // The first is the outermost, so it runs before the others and finishes after them
    extensions?: readonly Extension[];
    // What to do when a precondition says no, such as reply. Needed if anything has preconditions
    denied?: Runner.Denied;
  }

  // A client with plugins for interactions and each event. As a method, on would allow one without
  export interface ClientFor<E extends readonly Event.Type[]> extends Pick<
    Client,
    'plugins' | 'fetchApplication'
  > {
    on: (
      event: 'interactionCreate' | InstanceType<E[number]>['name'],
      listener: (...args: any[]) => unknown,
    ) => void;
  }
}

export class App<const E extends readonly Event.Type[] = []> {
  readonly commands: readonly (Registry.Runnable | CommandGroup)[];
  readonly #types: readonly App.CommandType[];
  readonly #client: () => App.ClientFor<E>;
  readonly #events: readonly Event.Type[];
  readonly #runner: Runner;
  readonly #attached = new WeakSet<App.ClientFor<E>>();

  constructor({ client, commands, events, extensions, denied }: App.Options<E>) {
    this.commands = commands.map((type) => new type());
    this.#types = commands;
    this.#events = events ?? [];

    const registry = new Registry(this.commands);
    if (!denied && registry.hasPreconditions)
      throw new Error('An app with preconditions needs denied, to answer when one says no');
    this.#runner = new Runner(registry, extensions ?? [], denied);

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

  // Every command as Discord is sent it, with what extensions add
  async describe(): Promise<Extension.Body[]> {
    return Promise.all(this.#types.map((type) => this.#runner.describe(() => new type().toJSON())));
  }

  // Replaces every command the application has everywhere, or the ones it has in one guild
  async register(guild?: Guild.Resolvable) {
    const application = await this.fetchApplication();
    const manager = guild ? application.commandsIn(guild) : application.commands;
    await manager.set(await this.describe());
  }

  // For plugins that keep a connection open, such as the gateway
  async start() {
    const plugins = this.#client().plugins.filter((plugin) => plugin.connect);
    if (!plugins.length) throw new Error('The client has no plugin to connect, such as Gateway');
    await Promise.all(plugins.map((plugin) => plugin.connect?.()));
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

  // On a Node server
  async listen(port: number, host?: string) {
    // Imported this way, bundlers for other hosts do not go looking for it
    const { createServer } = process.getBuiltinModule('node:http');
    const server = createServer(async (req, res) => {
      try {
        const chunks: Uint8Array[] = [];
        for await (const chunk of req) chunks.push(chunk);

        const request = new Request('http://localhost', {
          method: 'POST',
          headers: req.headers as Record<string, string>,
          body: new Blob(chunks as BlobPart[]),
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

  #attach(client: App.ClientFor<E>) {
    // How a client is made can give the same one again, which already has these listeners
    if (this.#attached.has(client)) return client;

    this.#attached.add(client);

    client.on('interactionCreate', (interaction: Interaction) => this.#runner.run(interaction));
    for (const type of this.#events) {
      const event = new type(client);
      client.on(event.name, (...args) => event.run(...args));
    }

    return client;
  }
}
