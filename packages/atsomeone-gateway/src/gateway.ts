import { Client, Payload, Plugin } from 'atsomeone';
import {
  type GatewayActivityUpdateData,
  type GatewayDispatchPayload,
  type GatewayIntentBits,
  type GatewaySendPayload,
  PresenceUpdateStatus,
  type Snowflake,
} from 'discord-api-types/v10';
import { Events, handlers, type RawEvents } from './events.js';
import { GatewayInfo } from './gateway-info.js';
import { Shard } from './shard.js';

declare module 'atsomeone' {
  interface Client {
    /**
     * Change how the bot shows up in member lists, replacing all of what it was. Added by the
     * `Gateway` plugin.
     *
     * It lasts until the process ends, and can be set before connecting.
     *
     * @throws If the client has no `Gateway`
     */
    setPresence(presence: Gateway.Presence): void;
  }
}

export namespace Gateway {
  /** What listeners get for each event the gateway adds to a client. */
  export type Events = {
    [Name in keyof RawEvents]: Name extends keyof typeof handlers
      ? ReturnType<(typeof handlers)[Name]>
      : [data: Payload.Read<RawEvents[Name]>];
  } & {
    [Events.Error]: [error: unknown];
  };

  /** Passes an event on as Discord sent it. */
  export type Forward = (event: keyof RawEvents, data: unknown) => Promise<void>;

  /** Somewhere that outlasts the process, such as Redis, or the storage of a Durable Object. */
  export interface Store {
    get(key: string): Promise<unknown>;
    put(key: string, value: unknown): Promise<unknown>;
    delete(key: string): Promise<unknown>;
  }

  /** How the bot shows up in member lists. */
  export interface Presence {
    /** The dot on its avatar, which is online unless given */
    status?: PresenceUpdateStatus;
    /** What it is doing, such as playing something, or a status of its own */
    activity?: GatewayActivityUpdateData;
  }

  /** How to connect to the gateway. */
  export interface Options {
    /** Which events Discord should send */
    intents: GatewayIntentBits | 0;
    /** With one, a restarted bot carries on from where it was, and gets the events it missed */
    store?: Store;
    /** How the bot shows up in member lists, until `setPresence` changes it */
    presence?: Presence;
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
  /** The events the gateway adds to a client, for `client.on`. */
  static readonly Events = Events;

  readonly #options: Gateway.Options;
  readonly #loading = new Set<string>();
  readonly #forwards: Gateway.Forward[] = [];
  #client?: Client<[Gateway]>;
  #shards: readonly Shard[] = [];
  #starting: Promise<readonly Shard[]> | undefined;
  #saving: ReturnType<typeof setInterval> | undefined;
  #refusal: Error | undefined;
  #isConnected = false;
  #presence: Gateway.Presence | undefined;

  constructor(options: Gateway.Options) {
    super();
    this.#options = options;
    this.#presence = options.presence;
  }

  /** Attach to a client, which calls this as it is made. */
  setup(client: Client<[Gateway]>) {
    this.#client = client;

    // Every client shares the class, so it looks for the plugin of its own
    Client.prototype.setPresence = function (presence) {
      this.plugin(Gateway)['~setPresence'](presence);
    };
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

  '~setPresence'(presence: Gateway.Presence) {
    this.#presence = presence;
    for (const shard of this.#shards) shard.sendPresence();
  }

  get '~intents'() {
    return this.#options.intents;
  }

  // Each guild is on one shard. False if that one is not connected
  '~send'(guildId: Snowflake, payload: GatewaySendPayload) {
    const id = Number((BigInt(guildId) >> 22n) % BigInt(this.#shards.length || 1));
    return this.#shards[id]?.send(payload) ?? false;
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
        this.#save().catch((error) => this['~fail'](error));
      }, 30_000);

    return Array.from({ length: count }, (_, id) => {
      return new Shard(client, {
        id,
        count,
        info,
        intents: this.#options.intents,
        session: saved?.sessions[id],
        presence: () => this.#presence && this.#writePresence(this.#presence),
        onDispatch: (payload) => void this.#dispatch(client, payload),
        onError: (error) => void this['~fail'](error),
        onRefused: (error) => void this.#refuse(client, error),
      });
    });
  }

  #writePresence({ status = PresenceUpdateStatus.Online, activity }: Gateway.Presence) {
    return { status, activities: activity ? [activity] : [], since: null, afk: false };
  }

  // Trying again without changing anything would only use up the bot's new sessions
  async #refuse(client: Client<[Gateway]>, error: Error) {
    this.#refusal = error;
    clearInterval(this.#saving);
    for (const shard of this.#shards) shard.close();
    this.#shards = [];

    await this.#options.store?.delete('gateway');
    // Before that, connect throws it
    if (this.#isConnected) await this['~fail'](error);
  }

  async #load(client: Client<[Gateway]>) {
    // A cache starts out empty, and Discord only fills it for a new session. Never with messages
    const { messages: _messages, ...filled } = client['~limits'];
    const isCaching = Object.values(filled).some((limit) => limit > 0);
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
    // The guilds it is already in come each time it connects, and are only of use to a cache
    const isLoading = payload.t === Events.GuildCreate && this.#loading.has(payload.d.id);
    if (!isLoading)
      for (const forward of this.#forwards)
        void forward(payload.t, payload.d).catch((error) => this['~fail'](error));

    // A new session, which makes the saved one useless
    if (payload.t === Events.Ready) void this.#save().catch((error) => this['~fail'](error));

    try {
      // Before emitting, so listeners see the cache as it is after the event
      const handler = Reflect.get(handlers, payload.t);
      if (handler) await client.emit(payload.t, ...handler(client, payload.d, this.#loading));
      else if (client.listenerCount(payload.t))
        await client.emit(payload.t, ...([Payload.read(payload.d)] as any));
    } catch (error) {
      await this['~fail'](error);
    }
  }

  async '~fail'(error: unknown) {
    if (!this.#client?.listenerCount(Events.Error)) throw error;
    await this.#client.emit(Events.Error, error);
  }
}
