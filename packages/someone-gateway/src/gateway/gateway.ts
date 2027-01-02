import { Collection, type ReadonlyCollection } from '@discordjs/collection';
import {
  type BaseManager,
  Client,
  DetachedPluginError,
  type GuildManager,
  type GuildMember,
  GuildMemberManager,
  type GuildVoiceChannel,
  MissingCredentialError,
  MissingPluginError,
  PartialClientUser,
  PartialGuild,
  Payload,
  Plugin,
} from 'atsomeone';
import {
  type GatewayActivityUpdateData,
  type GatewayDispatchPayload,
  type GatewayIntentBits,
  PresenceUpdateStatus,
  type Snowflake,
} from 'discord-api-types/v10';
import { InvalidShardsError } from '#/errors/invalid-shards-error.js';
import { ChannelInfoRequest } from './channel-info-request.js';
import { Events, handlers, type RawEvents } from './events.js';
import { GatewayInfo } from './gateway-info.js';
import { MemberRequest } from './member-request.js';
import { Shard } from './shard.js';

declare module 'atsomeone' {
  interface Client<Plugins extends readonly Plugin<any>[]> {
    /**
     * Installed `Gateway` plugin.
     *
     * @throws If the client has no `Gateway` plugin.
     */
    readonly gateway: Gateway;
  }

  interface PartialClientUser<Data extends PartialUser.Data> {
    /**
     * Replaces the bot's presence in member lists for the lifetime of the process. The `Gateway`
     * plugin accepts updates before connecting.
     *
     * @throws If the client has no `Gateway` plugin.
     */
    setPresence(presence: Gateway.Presence): void;
  }

  interface GuildMemberManager {
    /**
     * Fetches several members with their presences, readable from `member.presence`. Requires the
     * `GuildPresences` intent and a `presences` cache limit.
     *
     * @throws If the presences cannot be fetched, such as when the guild's shard is not connected.
     */
    fetch(
      resolvables: readonly GuildMember.Resolvable[],
      options: BaseManager.FetchOptions & Gateway.PresenceOptions,
    ): Promise<Collection<Snowflake, GuildMember>>;
    /**
     * Fetches all guild members with their presences. Also requires the `GuildMembers` intent.
     *
     * @throws If the presences cannot be fetched, such as when the guild's shard is not connected.
     */
    fetch(options: Gateway.PresenceOptions): Promise<Collection<Snowflake, GuildMember>>;
  }

  interface PartialGuild {
    /**
     * Shard that receives the guild's events, or `undefined` if it does not run in this process or
     * the gateway has not connected yet.
     *
     * @throws If the client has no `Gateway` plugin.
     */
    readonly shard: Shard | undefined;
    /**
     * Requests the status and start time of the guild's active voice channels over the gateway.
     * Also updates cached channels.
     *
     * @throws If the guild's shard is not connected or no answer arrives within 10 seconds.
     */
    requestChannelInfo(): Promise<Collection<Snowflake, GuildVoiceChannel>>;
  }
}

export namespace Gateway {
  /** Listener arguments for each gateway event. */
  export type Events = {
    [Name in keyof RawEvents]: Name extends keyof typeof handlers
      ? ReturnType<(typeof handlers)[Name]>
      : [data: Payload.Read<RawEvents[Name]>];
  } & {
    [Events.Raw]: [payload: GatewayDispatchPayload];
    [Events.ShardConnect]: [shard: Shard, resumed: boolean];
    [Events.ShardDisconnect]: [shard: Shard, code: number | undefined];
  };

  /** Persistent session storage, such as Redis or Durable Object storage. */
  export interface Store {
    get(key: string): unknown;
    put(key: string, value: unknown): unknown;
    delete(key: string): unknown;
  }

  /** Bot status and activity displayed in member lists. */
  export interface Presence {
    /** Online status indicator. Defaults to online. */
    status?: PresenceUpdateStatus;
    /** Current activity or custom status. */
    activity?: GatewayActivityUpdateData;
  }

  /** Extra data to fetch with members. */
  export interface PresenceOptions {
    /** Whether to fetch presences too, which is only possible over the gateway. */
    presences?: boolean;
  }

  /** Shards assigned to this process. */
  export interface Shards {
    /** Total shard count across all processes. */
    count: number;
    /** Zero-based shard IDs assigned to this process. */
    ids: readonly number[];
  }

  /** Gateway connection options. */
  export interface Options {
    /** Bot token, the same as the client's. */
    token: string | undefined;
    /** Bit field selecting the event categories Discord sends. */
    intents: GatewayIntentBits | 0;
    /**
     * Persistent storage for sessions and guild caches. Enables session recovery and replay of
     * missed events when Discord allows resumption.
     */
    store?: Store;
    /** Initial presence until the first `setPresence` call. */
    presence?: Presence;
    /** Shard assignment. Defaults to all shards recommended by Discord. */
    shards?: Shards;
  }

  /** Saved session and cache metadata for one shard. */
  export interface Saved {
    /** Intents used to start the session. */
    intents: number;
    /** Total shard count when the session started. */
    count: number;
    /** Cache configuration for each guild, including limits such as `members:1000`. */
    cached: string[];
    /** Guild IDs with cached data. Each guild has a separate store entry. */
    guildIds: Snowflake[];
    /** Guilds pending initial delivery from Discord. */
    loading: Snowflake[];
    /** Session resume data, if available. */
    session: Shard.Session | undefined;
  }
}

/**
 * Receives Discord events over a persistent WebSocket. Uses Discord's recommended shard count by
 * default.
 *
 * @example
 * ```ts
 * const client = new Client({
 *   token: process.env.DISCORD_TOKEN,
 *   plugins: [
 *     new Gateway({
 *       token: process.env.DISCORD_TOKEN,
 *       intents: GatewayIntentBits.GuildMessages,
 *     }),
 *   ],
 * });
 *
 * await client.connect();
 * ```
 */
export class Gateway extends Plugin<Gateway.Events> {
  /** Event names available to `client.on` through the gateway. */
  static readonly Events = Events;

  static {
    Plugin.extend(Client, {
      get gateway() {
        return this.plugin(Gateway);
      },
    });

    Plugin.extend(PartialClientUser, {
      setPresence(presence) {
        const { gateway } = this.client;
        gateway.#presence = presence;
        for (const shard of gateway.#shards.values()) shard[' sendPresence']();
      },
    });

    Plugin.extend(PartialGuild, {
      get shard() {
        return this.client.gateway[' shardOf'](this.id);
      },
      async requestChannelInfo() {
        return this.client.gateway.#channelInfo.fetch(this);
      },
    });

    // Clients without a gateway share this method too, so they keep using HTTP
    Plugin.extend(GuildMemberManager, {
      async fetch(
        target?: any,
        options?: BaseManager.FetchOptions & Gateway.PresenceOptions,
      ): Promise<any> {
        const gateway = this.client.plugins.find((plugin) => plugin instanceof Gateway);
        if (!gateway && (options?.presences || target?.presences === true))
          throw new MissingPluginError({
            feature: 'Fetching presences',
            plugin: 'Gateway',
            installed: this.client.plugins.map((plugin) => plugin.constructor.name),
          });
        if (!gateway) return super.fetch(target, options);

        const members = await gateway.#members.fetch(this, target, options);
        return members ?? super.fetch(target, options);
      },
    });
  }

  readonly #options: Gateway.Options;
  readonly #loading = new Set<string>();
  // Guilds changed since the last save
  readonly #changed = new Set<Snowflake>();
  // Persisted guild IDs by shard
  readonly #stored = new Map<number, ReadonlySet<Snowflake>>();
  readonly #members = new MemberRequest(this);
  readonly #channelInfo = new ChannelInfoRequest(this);
  #client?: Client<[Gateway]>;
  #shards: ReadonlyCollection<number, Shard> = new Collection();
  #starting: Promise<readonly Shard[]> | undefined;
  #saving: ReturnType<typeof setInterval> | undefined;
  // Serialise saves so an older snapshot cannot overwrite a newer one
  #saved: Promise<void> = Promise.resolve();
  #refusal: Error | undefined;
  #isConnected = false;
  #presence: Gateway.Presence | undefined;

  /**
   * @throws If the shard list is empty or contains duplicate IDs or IDs outside the configured
   *   count.
   */
  constructor(options: Gateway.Options) {
    super();
    if (options.shards) Gateway.#check(options.shards);
    this.#options = options;
    this.#presence = options.presence;
  }

  static #check({ count, ids }: Gateway.Shards) {
    const isValid = ids.every((id) => Number.isInteger(id) && id >= 0 && id < count);
    if (!isValid || !ids.length || new Set(ids).size !== ids.length)
      throw new InvalidShardsError({ ids, count });
  }

  /** Attaches the plugin during client construction. */
  setup(client: Client<[Gateway]>) {
    this.#client = client;
  }

  /** Shards running in this process by ID. Empty until `connect` is called. */
  get shards() {
    return this.#shards;
  }

  /**
   * Average ping of the connected shards in milliseconds. `undefined` if none has one yet, which
   * takes a moment after connecting.
   */
  get ping() {
    const pings = this.#shards.map((shard) => shard.ping).filter((ping) => ping !== undefined);
    if (!pings.length) return undefined;
    return Math.round(pings.reduce((total, ping) => total + ping, 0) / pings.length);
  }

  // Wait for readiness on the first connection. Later calls can reuse it
  override async connect() {
    if (!this.#client) throw new DetachedPluginError({ plugin: 'Gateway' });
    if (this.#refusal) throw this.#refusal;

    if (!this.#shards.size) {
      this.#starting ??= this.#start(this.#client).finally(() => (this.#starting = undefined));
      const shards = await this.#starting;
      this.#shards = new Collection(shards.map((shard) => [shard.id, shard]));
    }

    await Promise.all(this.#shards.map((shard) => shard[' open']()));
    if (this.#refusal) throw this.#refusal;
    this.#isConnected = true;
  }

  /**
   * Disconnects the gateway. With a store, the next connection can attempt to resume the saved
   * session.
   */
  override async destroy() {
    await this.#starting?.catch(() => {});
    clearInterval(this.#saving);
    for (const shard of this.#shards.values()) shard[' close'](this.#options.store !== undefined);

    await this.#save();
    this.#shards = new Collection();
    this.#isConnected = false;
  }

  ' shardOf'(guildId: Snowflake) {
    return this.#shards.find((shard) => shard.has(guildId));
  }

  get ' intents'() {
    return this.#options.intents;
  }

  // Initial GuildCreate events populate the cache on each connection. True until handled
  ' isLoading'(payload: GatewayDispatchPayload) {
    return payload.t === Events.GuildCreate && this.#loading.has(payload.d.id);
  }

  async #start(client: Client<[Gateway]>) {
    const { token } = this.#options;
    if (!token) throw new MissingCredentialError({ feature: 'Gateway', credential: 'token' });

    const info = new GatewayInfo(client);
    const { count, ids } = this.#options.shards ?? (await this.#findShards(client, info));
    const sessions = await Promise.all(ids.map((id) => this.#restore(client, id, count)));

    // Batch writes to keep storage costs and latency off the event path
    if (this.#options.store)
      this.#saving = setInterval(() => {
        this.#save().catch((error) => client.emit(Client.Events.Error, error));
      }, 30_000);

    return ids.map((id, index) => {
      const shard: Shard = new Shard({
        id,
        count,
        token,
        info,
        intents: this.#options.intents,
        session: sessions[index],
        presence: () => this.#presence && this.#writePresence(this.#presence),
        onDispatch: (payload) => void this.#dispatch(client, shard, payload),
        onConnect: (resumed) => this.#emit(client, Events.ShardConnect, shard, resumed),
        onDisconnect: (code) => this.#emit(client, Events.ShardDisconnect, shard, code),
        onError: (error) => void client.emit(Client.Events.Error, error),
        onRefused: (error) => void this.#refuse(client, error),
      });
      return shard;
    });
  }

  // Resuming sessions requires the previous shard count even if Discord now recommends more
  async #findShards(client: Client<[Gateway]>, info: GatewayInfo): Promise<Gateway.Shards> {
    const saved = await this.#load(0);
    const canResume = saved && this.#canResume(client, saved);
    const count = canResume ? saved.count : (await info.fetch()).shards;
    return { count, ids: Array.from({ length: count }, (_, id) => id) };
  }

  #writePresence({ status = PresenceUpdateStatus.Online, activity }: Gateway.Presence) {
    return { status, activities: activity ? [activity] : [], since: null, afk: false };
  }

  // Retrying a permanent rejection would waste session starts
  async #refuse(client: Client<[Gateway]>, error: Error) {
    this.#refusal = error;
    clearInterval(this.#saving);
    const shards = [...this.#shards.values()];
    this.#shards = new Collection();
    for (const shard of shards) shard[' close']();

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

    // During startup, connect reports the error directly
    if (this.#isConnected) await client.emit(Client.Events.Error, error);
  }

  // Key sessions by shard so shards can move between processes sharing a store
  #keyOf(id: number) {
    return `gateway:${id}`;
  }

  // Store guilds separately because a whole shard can exceed the store's entry size limit
  #keyOfGuild(id: Snowflake) {
    return `gateway:guild:${id}`;
  }

  // Discord sends no message history on startup, and member data already includes users
  #cachedBy(client: Client<[Gateway]>) {
    const { messages: _messages, users: _users, ...limits } = client[' limits'];
    return Object.entries(limits)
      .filter(([, limit]) => limit > 0)
      .map(([name, limit]) => `${name}:${limit}`)
      .sort();
  }

  async #load(id: number) {
    return (await this.#options.store?.get(this.#keyOf(id))) as Gateway.Saved | null | undefined;
  }

  // Only a new session applies changed intents and delivers the full guild list
  #canResume(client: Client<[Gateway]>, { intents, cached }: Gateway.Saved) {
    return intents === this.#options.intents && String(cached) === String(this.#cachedBy(client));
  }

  // Restore the cache alongside the session that produced it
  async #restore(client: Client<[Gateway]>, id: number, count: number) {
    const { store } = this.#options;
    const saved = await this.#load(id);
    if (!store || !saved) return undefined;

    const { guildIds = [], loading, session } = saved;
    this.#stored.set(id, new Set(guildIds));
    // Changing the shard count changes which guilds belong to this session
    if (saved.count !== count || !this.#canResume(client, saved)) return undefined;

    const guilds = (await Promise.all(
      guildIds.map((guildId) => store.get(this.#keyOfGuild(guildId))),
    )) as (GuildManager.Saved | null | undefined)[];
    // Start a new session if a guild snapshot is missing. Resuming would skip that guild's initial
    // data
    if (!guilds.every((guild) => guild)) return undefined;

    for (const guild of guilds) client.guilds[' load'](guild!);
    for (const guildId of loading) this.#loading.add(guildId);
    return session;
  }

  async #save(shards: readonly Shard[] = [...this.#shards.values()]) {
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
    // Capture a consistent snapshot before the first await
    const stored = this.#stored.get(shard.id) ?? new Set();
    const guildIds = new Set([...client.guilds[' knownIds']()].filter((id) => shard.has(id)));
    const changed = new Set([...this.#changed].filter((id) => shard.has(id)));
    for (const id of changed) this.#changed.delete(id);

    const guilds = [...guildIds]
      .filter((id) => changed.has(id) || !stored.has(id))
      .map((id) => ({ key: this.#keyOfGuild(id), guild: client.guilds[' save'](id) }));
    const saved: Gateway.Saved = {
      intents: this.#options.intents,
      count: shard.count,
      cached: this.#cachedBy(client),
      guildIds: [...guildIds],
      loading: [...this.#loading].filter((id) => shard.has(id)),
      session: shard[' session'] && { ...shard[' session'] },
    };

    try {
      await Promise.all(guilds.map(({ key, guild }) => store.put(key, guild)));
      // Write the session last so an interrupted save replays events from the previous checkpoint
      await store.put(this.#keyOf(shard.id), saved);

      // Leave guilds that moved to another shard for their new shard to manage
      const gone = [...stored].filter((id) => shard.has(id) && !guildIds.has(id));
      await Promise.all(gone.map((id) => store.delete(this.#keyOfGuild(id))));
      this.#stored.set(shard.id, guildIds);
    } catch (error) {
      for (const id of changed) this.#changed.add(id);
      throw error;
    }
  }

  // Ignore message activity here. Caching authors would mark guilds dirty on nearly every message
  #markChanged(payload: GatewayDispatchPayload) {
    if (!this.#options.store) return;
    // Presences change constantly, so they count only when the snapshot includes them
    const hasPresences = (this.#client?.[' limits'].presences ?? 0) > 0;
    const isPresence = payload.t === Events.PresenceUpdate && hasPresences;
    if (!isPresence && !/^(GUILD|CHANNEL|THREAD|VOICE)_/.test(payload.t)) return;

    const data = payload.d as { id?: Snowflake; guild_id?: Snowflake };
    const id = data.guild_id ?? data.id;
    if (id) this.#changed.add(id);
  }

  #emit<
    Name extends typeof Events.Raw | typeof Events.ShardConnect | typeof Events.ShardDisconnect,
  >(client: Client<[Gateway]>, event: Name, ...args: Gateway.Events[Name]) {
    void client
      .emit(event, ...(args as any))
      .catch((error) => client.emit(Client.Events.Error, error));
  }

  async #dispatch(client: Client<[Gateway]>, shard: Shard, payload: GatewayDispatchPayload) {
    // Slow raw listeners, such as the relay, must not hold up the event
    this.#emit(client, Events.Raw, payload);

    this.#markChanged(payload);
    // Replace the obsolete session snapshot after the Ready handler finishes
    if (payload.t === Events.Ready)
      void this.#save([shard]).catch((error) => client.emit(Client.Events.Error, error));

    try {
      // Update the cache before listeners read it
      const handler = Reflect.get(handlers, payload.t);
      const args = handler?.(client, payload.d, this.#loading) ?? [];
      for (const request of [this.#members, this.#channelInfo]) request.receive(payload, args);
      if (handler) await client.emit(payload.t, ...args);
      else if (client.listenerCount(payload.t))
        await client.emit(payload.t, ...([Payload.read(payload.d)] as any));
    } catch (error) {
      await client.emit(Client.Events.Error, error);
    }
  }
}
