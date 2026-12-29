import { type Client, Payload, Plugin } from 'bitzer';
import {
  GatewayDispatchEvents,
  type GatewayDispatchPayload,
  type GatewayIntentBits,
} from 'discord-api-types/v10';
import { names, type RawEvents } from './events.js';
import { GatewayInfo } from './gateway-info.js';
import { handlers } from './handlers.js';
import { Shard } from './shard.js';

export namespace Gateway {
  /** The events the gateway adds to a client. */
  export type Events = {
    [Name in keyof RawEvents]: Name extends keyof typeof handlers
      ? ReturnType<(typeof handlers)[Name]>
      : [data: Payload.Read<RawEvents[Name]>];
  } & {
    /**
     * From a listener that threw, or the connection. Without a listener for it, these are thrown
     */
    error: [error: unknown];
  };

  /** Passes an event on as Discord sent it. */
  export type Forward = (event: keyof RawEvents, data: unknown) => Promise<void>;

  /** Somewhere that outlasts the process, such as Redis, or the storage of a Durable Object. */
  export interface Store {
    get(key: string): Promise<unknown>;
    put(key: string, value: unknown): Promise<unknown>;
    delete(key: string): Promise<unknown>;
  }

  /** How to connect to the gateway. */
  export interface Options {
    /** Which events Discord should send */
    intents: GatewayIntentBits | 0;
    /** With one, a restarted bot carries on from where it was, and gets the events it missed */
    store?: Store;
  }

  /** What the gateway keeps in the store. */
  export interface Saved {
    /** The intents the sessions began with */
    intents: number;
    /** One for each shard, in order */
    sessions: (Shard.Session | undefined)[];
  }
}

/**
 * Receives events over a WebSocket, with as many shards as Discord suggests.
 *
 * @example
 * ```ts
 * const client = new Client({
 *   env: { token: process.env.DISCORD_TOKEN },
 *   plugins: [new Gateway({ intents: GatewayIntentBits.GuildMessages })],
 * });
 *
 * await client.plugin(Gateway).connect();
 * ```
 */
export class Gateway extends Plugin<Gateway.Events, 'token'> {
  readonly #options: Gateway.Options;
  readonly #loading = new Set<string>();
  readonly #forwards: Gateway.Forward[] = [];
  #client?: Client<[Gateway]>;
  #shards: readonly Shard[] = [];
  #starting: Promise<readonly Shard[]> | undefined;
  #saving: ReturnType<typeof setInterval> | undefined;
  #refusal: Error | undefined;
  #isConnected = false;

  constructor(options: Gateway.Options) {
    super();
    this.#options = options;
  }

  /** Attach to a client, which calls this as it is made. */
  setup(client: Client<[Gateway]>) {
    this.#client = client;
  }

  // Done once the bot is ready. Does nothing if it already is, so it can be called at any time
  override async connect() {
    if (!this.#client) throw new Error('Add the gateway to a client before connecting it');
    if (this.#refusal) throw this.#refusal;

    if (!this.#shards.length) {
      this.#starting ??= this.#start(this.#client).finally(() => (this.#starting = undefined));
      this.#shards = await this.#starting;
    }

    await Promise.all(this.#shards.map((shard) => shard.open()));
    if (this.#refusal) throw this.#refusal;
    this.#isConnected = true;
  }

  /** Disconnect. With a `store`, connecting again later still carries on from here. */
  async destroy() {
    await this.#starting?.catch(() => {});
    clearInterval(this.#saving);
    for (const shard of this.#shards) shard.close(this.#options.store !== undefined);

    await this.#save();
    this.#shards = [];
    this.#isConnected = false;
  }

  // For plugins that pass events on as Discord sent them, such as a relay
  '~forward'(forward: Gateway.Forward) {
    this.#forwards.push(forward);
  }

  async #start(client: Client<[Gateway]>) {
    const info = new GatewayInfo(client);
    const saved = await this.#load(client);
    const count = saved?.sessions.length ?? (await info.fetch()).shards;

    // Now and then and not for every event, as writing could be slow or cost something
    if (this.#options.store)
      this.#saving = setInterval(() => {
        this.#save().catch((error) => this.#fail(client, error));
      }, 30_000);

    return Array.from({ length: count }, (_, id) => {
      return new Shard(client, {
        id,
        count,
        info,
        intents: this.#options.intents,
        session: saved?.sessions[id],
        onDispatch: (payload) => void this.#dispatch(client, payload),
        onError: (error) => void this.#fail(client, error),
        onRefused: (error) => void this.#refuse(client, error),
      });
    });
  }

  // Trying again without changing anything would only use up the bot's new sessions
  async #refuse(client: Client<[Gateway]>, error: Error) {
    this.#refusal = error;
    clearInterval(this.#saving);
    for (const shard of this.#shards) shard.close();
    this.#shards = [];

    await this.#options.store?.delete('gateway');
    // Before that, connect throws it
    if (this.#isConnected) await this.#fail(client, error);
  }

  async #load(client: Client<[Gateway]>) {
    // A cache starts out empty, and Discord only fills it for a new session
    const isCaching = Object.values(client['~limits']).some((limit) => limit > 0);
    if (isCaching) return undefined;

    const saved = (await this.#options.store?.get('gateway')) as Gateway.Saved | undefined;
    // A session keeps the intents it began with, so new ones need a new session
    return saved?.intents === this.#options.intents ? saved : undefined;
  }

  async #save() {
    const { store } = this.#options;
    if (!store || !this.#shards.length) return;

    const sessions = this.#shards.map((shard) => shard.session);
    const saved: Gateway.Saved = { intents: this.#options.intents, sessions };
    await store.put('gateway', saved);
  }

  async #dispatch(client: Client<[Gateway]>, payload: GatewayDispatchPayload) {
    const name = names.get(payload.t);
    // Discord sends some events it does not document
    if (!name) return;

    // The guilds it is already in come each time it connects, and are only of use to a cache
    const isLoading =
      payload.t === GatewayDispatchEvents.GuildCreate && this.#loading.has(payload.d.id);
    if (!isLoading)
      for (const forward of this.#forwards)
        void forward(name, payload.d).catch((error) => this.#fail(client, error));

    // A new session, which makes the saved one useless
    if (name === 'ready') void this.#save().catch((error) => this.#fail(client, error));

    try {
      // Before emitting, so listeners see the cache as it is after the event
      const handler = Reflect.get(handlers, name);
      if (handler) await client.emit(name, ...handler(client, payload.d, this.#loading));
      else if (client.listenerCount(name))
        await client.emit(name, ...([Payload.read(payload.d)] as any));
    } catch (error) {
      await this.#fail(client, error);
    }
  }

  async #fail(client: Client<[Gateway]>, error: unknown) {
    if (!client.listenerCount('error')) throw error;
    await client.emit('error', error);
  }
}
