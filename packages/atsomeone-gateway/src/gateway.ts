import { type Client, type GuildManager, PartialClientUser, Payload, Plugin } from 'atsomeone';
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
  interface PartialClientUser<Data extends PartialUser.Data> {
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
    get(key: string): unknown;
    put(key: string, value: unknown): unknown;
    delete(key: string): unknown;
  }

  /** How the bot shows up in member lists. */
  export interface Presence {
    /** The dot on its avatar, which is online unless given */
    status?: PresenceUpdateStatus;
    /** What it is doing, such as playing something, or a status of its own */
    activity?: GatewayActivityUpdateData;
  }

  /** The part of a bot's shards that one process runs. */
  export interface Shards {
    /** How many the bot has in all, the same in every process */
    count: number;
    /** The ones to run here, counting from 0 */
    ids: readonly number[];
  }

  /** How to connect to the gateway. */
  export interface Options {
    /** Which events Discord should send */
    intents: GatewayIntentBits | 0;
    /**
     * With one, a restarted bot carries on from where it was, with what it had cached of each guild,
     * and gets the events it missed
     */
    store?: Store;
    /** How the bot shows up in member lists, until `setPresence` changes it */
    presence?: Presence;
    /** Which shards to run, all that Discord suggests unless given */
    shards?: Shards;
  }

  /** What the gateway keeps in the store for each shard. */
  export interface Saved {
    /** The intents the session began with */
    intents: number;
    /** How many shards the bot had */
    count: number;
    /** What was cached of each guild and how many of it, such as `members:1000` */
    cached: string[];
    /** The guilds with anything cached, each of which has its own place in the store */
    guildIds: Snowflake[];
    /** The guilds that Discord was still to send */
    loading: Snowflake[];
    /** What to carry on from, if it had got that far */
    session: Shard.Session | undefined;
  }
}

/**
 * Receives events over a WebSocket, with as many shards as Discord suggests unless told which.
 *
 * @example
 * ```ts
 * const client = new Client({
 *   env: { token: process.env.DISCORD_TOKEN },
 *   plugins: [new Gateway({ intents: GatewayIntentBits.GuildMessages })],
 * });
 *
 * await client.connect();
 * ```
 */
export class Gateway extends Plugin<Gateway.Events, 'token'> {
  /** The events the gateway adds to a client, for `client.on`. */
  static readonly Events = Events;

  readonly #options: Gateway.Options;
  readonly #loading = new Set<string>();
  // Guilds that are not in the store as they are now, and by shard, those that are there at all
  readonly #changed = new Set<Snowflake>();
  readonly #stored = new Map<number, ReadonlySet<Snowflake>>();
  readonly #forwards: Gateway.Forward[] = [];
  #client?: Client<[Gateway]>;
  #shards: readonly Shard[] = [];
  #starting: Promise<readonly Shard[]> | undefined;
  #saving: ReturnType<typeof setInterval> | undefined;
  // Saves go one after another, or an older one could be the last to be written
  #saved: Promise<void> = Promise.resolve();
  #refusal: Error | undefined;
  #isConnected = false;
  #presence: Gateway.Presence | undefined;

  /** @throws If `shards` has no ids, or one that is repeated or not below the count */
  constructor(options: Gateway.Options) {
    super();
    if (options.shards) Gateway.#check(options.shards);
    this.#options = options;
    this.#presence = options.presence;
  }

  static #check({ count, ids }: Gateway.Shards) {
    if (!ids.length) throw new Error('Give the gateway at least one shard to run');
    if (new Set(ids).size !== ids.length) throw new Error('Each shard can only be run once');

    const wrong = ids.find((id) => !Number.isInteger(id) || id < 0 || id >= count);
    if (wrong !== undefined)
      throw new Error(`There is no shard ${wrong}, as they go from 0 to ${count - 1}`);
  }

  /** Attach to a client, which calls this as it is made. */
  setup(client: Client<[Gateway]>) {
    this.#client = client;

    // Every client shares the class, so it looks for the plugin of its own
    PartialClientUser.prototype.setPresence = function (presence) {
      this.client.plugin(Gateway)['~setPresence'](presence);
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
  override async destroy() {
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

  // Each guild is on one shard. False if that one is not connected, or not run here
  '~send'(guildId: Snowflake, payload: GatewaySendPayload) {
    return this.#shards.find((shard) => shard.has(guildId))?.send(payload) ?? false;
  }

  // For plugins that pass events on as Discord sent them, such as a relay
  '~forward'(forward: Gateway.Forward) {
    this.#forwards.push(forward);
  }

  async #start(client: Client<[Gateway]>) {
    const info = new GatewayInfo(client);
    const { count, ids } = this.#options.shards ?? (await this.#findShards(client, info));
    const sessions = await Promise.all(ids.map((id) => this.#restore(client, id, count)));

    // Now and then and not for every event, as writing could be slow or cost something
    if (this.#options.store)
      this.#saving = setInterval(() => {
        this.#save().catch((error) => this['~fail'](error));
      }, 30_000);

    return ids.map((id, index) => {
      const shard: Shard = new Shard(client, {
        id,
        count,
        info,
        intents: this.#options.intents,
        session: sessions[index],
        presence: () => this.#presence && this.#writePresence(this.#presence),
        onDispatch: (payload) => void this.#dispatch(client, shard, payload),
        onError: (error) => void this['~fail'](error),
        onRefused: (error) => void this.#refuse(client, error),
      });
      return shard;
    });
  }

  // As many as last time if there are sessions to carry on, as Discord could suggest more by now
  async #findShards(client: Client<[Gateway]>, info: GatewayInfo): Promise<Gateway.Shards> {
    const saved = await this.#load(0);
    const canResume = saved && this.#canResume(client, saved);
    const count = canResume ? saved.count : (await info.fetch()).shards;
    return { count, ids: Array.from({ length: count }, (_, id) => id) };
  }

  #writePresence({ status = PresenceUpdateStatus.Online, activity }: Gateway.Presence) {
    return { status, activities: activity ? [activity] : [], since: null, afk: false };
  }

  // Trying again without changing anything would only use up the bot's new sessions
  async #refuse(client: Client<[Gateway]>, error: Error) {
    this.#refusal = error;
    clearInterval(this.#saving);
    const shards = this.#shards;
    this.#shards = [];
    for (const shard of shards) shard.close();

    const { store } = this.#options;
    if (store) {
      await this.#saved;
      await Promise.all(
        shards.flatMap(({ id }) => [
          store.delete(this.#keyOf(id)),
          ...[...(this.#stored.get(id) ?? [])].map((guildId) =>
            store.delete(this.#keyOfGuild(guildId)),
          ),
        ]),
      );
      this.#stored.clear();
    }

    // Before that, connect throws it
    if (this.#isConnected) await this['~fail'](error);
  }

  // One each, so processes can share a store, and a shard can move between them
  #keyOf(id: number) {
    return `gateway:${id}`;
  }

  // On their own, as all of a shard's could be more than a store takes at once
  #keyOfGuild(id: Snowflake) {
    return `gateway:guild:${id}`;
  }

  // Not messages, which Discord never sends old ones of, or users, who come with the members
  #cachedBy(client: Client<[Gateway]>) {
    const { messages: _messages, users: _users, ...limits } = client['~limits'];
    return Object.entries(limits)
      .filter(([, limit]) => limit > 0)
      .map(([name, limit]) => `${name}:${limit}`)
      .sort();
  }

  async #load(id: number) {
    return (await this.#options.store?.get(this.#keyOf(id))) as Gateway.Saved | null | undefined;
  }

  // A session keeps the intents it began with, so new ones need a new session. So does caching
  // something else, as Discord only sends every guild for a new one
  #canResume(client: Client<[Gateway]>, { intents, cached }: Gateway.Saved) {
    return intents === this.#options.intents && String(cached) === String(this.#cachedBy(client));
  }

  // Fills the cache with what it had, and gives the session to carry on with
  async #restore(client: Client<[Gateway]>, id: number, count: number) {
    const { store } = this.#options;
    const saved = await this.#load(id);
    if (!store || !saved) return undefined;

    const { guildIds = [], loading, session } = saved;
    this.#stored.set(id, new Set(guildIds));
    // A session only has the guilds its shard had then
    if (saved.count !== count || !this.#canResume(client, saved)) return undefined;

    const guilds = (await Promise.all(
      guildIds.map((guildId) => store.get(this.#keyOfGuild(guildId))),
    )) as (GuildManager.Saved | null | undefined)[];
    // Nor does Discord send any that were lost, unless it is a new one
    if (!guilds.every((guild) => guild)) return undefined;

    for (const guild of guilds) client.guilds['~load'](guild!);
    for (const guildId of loading) this.#loading.add(guildId);
    return session;
  }

  async #save(shards = this.#shards) {
    const { store } = this.#options;
    const client = this.#client;
    if (!store || !client) return;

    const saved = this.#saved.then(async () => {
      await Promise.all(shards.map((shard) => this.#saveShard(client, store, shard)));
    });
    this.#saved = saved.catch(() => {});
    await saved;
  }

  async #saveShard(client: Client<[Gateway]>, store: Gateway.Store, shard: Shard) {
    // All of it from the same moment, so before anything is awaited
    const stored = this.#stored.get(shard.id) ?? new Set();
    const guildIds = new Set([...client.guilds['~knownIds']()].filter((id) => shard.has(id)));
    const changed = new Set([...this.#changed].filter((id) => shard.has(id)));
    for (const id of changed) this.#changed.delete(id);

    const guilds = [...guildIds]
      .filter((id) => changed.has(id) || !stored.has(id))
      .map((id) => ({ key: this.#keyOfGuild(id), guild: client.guilds['~save'](id) }));
    const saved: Gateway.Saved = {
      intents: this.#options.intents,
      count: shard.count,
      cached: this.#cachedBy(client),
      guildIds: [...guildIds],
      loading: [...this.#loading].filter((id) => shard.has(id)),
      session: shard.session && { ...shard.session },
    };

    try {
      await Promise.all(guilds.map(({ key, guild }) => store.put(key, guild)));
      // Last, so that if this is cut off, the events since the time before come again
      await store.put(this.#keyOf(shard.id), saved);

      // Those on another shard by now are for that one to keep
      const gone = [...stored].filter((id) => shard.has(id) && !guildIds.has(id));
      await Promise.all(gone.map((id) => store.delete(this.#keyOfGuild(id))));
      this.#stored.set(shard.id, guildIds);
    } catch (error) {
      for (const id of changed) this.#changed.add(id);
      throw error;
    }
  }

  // Not for messages, which can also cache who sent them, as that would be nearly all the time
  #markChanged(payload: GatewayDispatchPayload) {
    if (!this.#options.store) return;
    if (!/^(GUILD|CHANNEL|THREAD|VOICE)_/.test(payload.t)) return;

    const data = payload.d as { id?: Snowflake; guild_id?: Snowflake };
    const id = data.guild_id ?? data.id;
    if (id) this.#changed.add(id);
  }

  async #dispatch(client: Client<[Gateway]>, shard: Shard, payload: GatewayDispatchPayload) {
    // The guilds it is already in come each time it connects, and are only of use to a cache
    const isLoading = payload.t === Events.GuildCreate && this.#loading.has(payload.d.id);
    if (!isLoading)
      for (const forward of this.#forwards)
        void forward(payload.t, payload.d).catch((error) => this['~fail'](error));

    this.#markChanged(payload);
    // A new session, which makes the saved one useless. It is written once the handler is done
    if (payload.t === Events.Ready) void this.#save([shard]).catch((error) => this['~fail'](error));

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
