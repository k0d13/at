import type { Client } from 'atsomeone';
import {
  GatewayCloseCodes,
  GatewayDispatchEvents,
  type GatewayDispatchPayload,
  GatewayOpcodes,
  type GatewayPresenceUpdateData,
  type GatewayReceivePayload,
  type GatewaySendPayload,
  type Snowflake,
} from 'discord-api-types/v10';
import { GatewayRefusedError } from '#/errors/gateway-refused-error.js';
import type { GatewayInfo } from './gateway-info.js';

export namespace Shard {
  // Session data required to resume after a disconnect
  export interface Session {
    id: string;
    url: string | undefined;
    sequence: number;
  }

  export interface Options {
    id: number;
    count: number;
    intents: number;
    info: GatewayInfo;
    // Previous session to resume, if available
    session: Session | undefined;
    // Read the latest presence each time because it can change while connected
    presence(): GatewayPresenceUpdateData | undefined;
    onDispatch(payload: GatewayDispatchPayload): void;
    onConnect(resumed: boolean): void;
    // The code is undefined if this side closed the connection
    onDisconnect(code: number | undefined): void;
    onError(error: unknown): void;
    // Reports a rejection that reconnecting cannot resolve
    onRefused(error: Error): void;
  }
}

/** One of the gateway's connections, which reconnects by itself after an interruption. */
export class Shard {
  static readonly #refusals = new Set<number | undefined>([
    GatewayCloseCodes.AuthenticationFailed,
    GatewayCloseCodes.InvalidShard,
    GatewayCloseCodes.ShardingRequired,
    GatewayCloseCodes.InvalidAPIVersion,
    GatewayCloseCodes.InvalidIntents,
    GatewayCloseCodes.DisallowedIntents,
  ]);

  readonly #client: Client;
  readonly #options: Shard.Options;
  readonly #started = Promise.withResolvers<void>();
  #session: Shard.Session | undefined;
  #socket: WebSocket | undefined;
  #opening: Promise<void> | undefined;
  #isClosed = false;
  #isConnected = false;
  #isAcknowledged = true;
  #ping: number | undefined;
  // When the heartbeat being timed was sent
  #sentAt: number | undefined;
  #attempts = 0;
  #heartbeat: ReturnType<typeof setTimeout> | undefined;
  #timeout: ReturnType<typeof setTimeout> | undefined;
  #reopen: ReturnType<typeof setTimeout> | undefined;

  constructor(client: Client, options: Shard.Options) {
    this.#client = client;
    this.#options = options;
    this.#session = options.session;
  }

  get id() {
    return this.#options.id;
  }

  /** Total shard count across all processes. */
  get count() {
    return this.#options.count;
  }

  /** Whether events are arriving. `false` while connecting or reconnecting. */
  get connected() {
    return this.#isConnected;
  }

  /**
   * Milliseconds Discord took to answer the last heartbeat. `undefined` while disconnected, and
   * until the first answer just after connecting.
   */
  get ping() {
    return this.#ping;
  }

  get '~session'() {
    return this.#session;
  }

  /** Checks whether this shard receives the events of a guild. */
  has(guildId: Snowflake) {
    return (BigInt(guildId) >> 22n) % BigInt(this.count) === BigInt(this.id);
  }

  /**
   * Sends a payload to Discord, such as a voice state update from an audio library.
   *
   * @returns Whether the payload was sent. `false` while the shard is not connected.
   */
  send(payload: GatewaySendPayload) {
    // Discord accepts payloads only once the shard is ready
    if (!this.#isConnected) return false;
    this.#send(payload);
    return true;
  }

  // Resolves when the shard first becomes ready or closes
  async '~open'() {
    if (!this.#socket && !this.#isClosed) {
      clearTimeout(this.#reopen);
      this.#opening ??= this.#connect().finally(() => (this.#opening = undefined));
      await this.#opening;
    }

    await this.#started.promise;
  }

  // Close permanently. Ending the session also marks the bot offline
  '~close'(keepSession = false, code?: number) {
    this.#isClosed = true;
    this.#started.resolve();
    clearTimeout(this.#reopen);
    this.#drop(keepSession, code);
  }

  '~sendPresence'() {
    const presence = this.#options.presence();
    if (presence) this.send({ op: GatewayOpcodes.PresenceUpdate, d: presence });
  }

  async #connect() {
    const url = new URL(await this.#findUrl());
    if (this.#isClosed) return;

    url.searchParams.set('v', '10');
    url.searchParams.set('encoding', 'json');

    const socket = new WebSocket(url);
    this.#socket = socket;
    this.#timeout = setTimeout(() => this.#restart(), 25_000);

    socket.addEventListener('message', ({ data }) => {
      if (this.#socket === socket) this.#receive(JSON.parse(String(data)));
    });
    socket.addEventListener('close', ({ code }) => {
      if (this.#socket === socket) this.#onClose(code);
    });
    socket.addEventListener('error', () => {
      if (this.#socket === socket) this.#onClose();
    });
  }

  async #findUrl() {
    const { id, info } = this.#options;
    if (!this.#session) return (await info.takeTurn(id)).url;
    return this.#session.url ?? (await info.fetch()).url;
  }

  #receive(payload: GatewayReceivePayload) {
    switch (payload.op) {
      case GatewayOpcodes.Hello: {
        const interval = payload.d.heartbeat_interval;
        this.#isAcknowledged = true;
        this.#beat(interval, interval * Math.random());
        this.#identify();
        break;
      }

      case GatewayOpcodes.Dispatch:
        this.#onDispatch(payload);
        break;

      case GatewayOpcodes.Heartbeat:
        this.#sendHeartbeat();
        break;

      case GatewayOpcodes.HeartbeatAck:
        this.#isAcknowledged = true;
        if (this.#sentAt !== undefined) this.#ping = Math.round(performance.now() - this.#sentAt);
        this.#sentAt = undefined;
        break;

      case GatewayOpcodes.InvalidSession:
        if (!payload.d) this.#session = undefined;
        this.#restart();
        break;

      case GatewayOpcodes.Reconnect:
        this.#restart();
        break;
    }
  }

  #identify() {
    const token = this.#client.env.get('token', true);

    if (this.#session) {
      const { id, sequence } = this.#session;
      this.#send({ op: GatewayOpcodes.Resume, d: { token, session_id: id, seq: sequence } });
      return;
    }

    const { id, count, intents } = this.#options;
    const properties = { os: 'unknown', browser: 'atsomeone', device: 'atsomeone' };
    this.#send({
      op: GatewayOpcodes.Identify,
      d: { token, intents, properties, shard: [id, count], presence: this.#options.presence() },
    });
  }

  #onDispatch(payload: GatewayDispatchPayload) {
    if (this.#session) this.#session.sequence = payload.s;

    if (payload.t === GatewayDispatchEvents.Ready) {
      const { session_id: id, resume_gateway_url: url } = payload.d;
      this.#session = { id, url, sequence: payload.s };
      this.#onReady();
    }
    if (payload.t === GatewayDispatchEvents.Resumed) {
      this.#onReady();
      // Presence may have changed since the session started
      this['~sendPresence']();
    }

    this.#options.onDispatch(payload);

    // After the dispatch, so listeners see the updated cache
    const isResumed = payload.t === GatewayDispatchEvents.Resumed;
    if (isResumed || payload.t === GatewayDispatchEvents.Ready) this.#options.onConnect(isResumed);
  }

  #onReady() {
    this.#isConnected = true;
    this.#started.resolve();
    this.#attempts = 0;
    clearTimeout(this.#timeout);
    // Measure the ping now, as the next heartbeat can be 40 seconds away
    this.#sendHeartbeat();
  }

  #onClose(code?: number) {
    if (Shard.#refusals.has(code)) {
      this['~close'](false, code);
      this.#options.onRefused(
        new GatewayRefusedError({
          shardId: this.id,
          shardCount: this.count,
          intents: this.#options.intents,
          closeCode: code!,
          reason: GatewayCloseCodes[code!]!,
        }),
      );
      return;
    }

    if (code === GatewayCloseCodes.InvalidSeq || code === GatewayCloseCodes.SessionTimedOut)
      this.#session = undefined;

    // A resume URL can expire before its session. Fall back to the default gateway
    if (this.#session && !this.#isConnected) this.#session.url = undefined;

    this.#restart(code);
  }

  #restart(code?: number) {
    this.#drop(true, code);

    const seconds = Math.min(2 ** this.#attempts++, 30);
    this.#reopen = setTimeout(() => {
      this['~open']().catch((error) => {
        this.#options.onError(error);
        this.#restart();
      });
    }, seconds * 1000);
  }

  #drop(keepSession: boolean, code?: number) {
    const socket = this.#socket;
    const wasConnected = this.#isConnected;
    this.#socket = undefined;
    this.#isConnected = false;
    this.#ping = undefined;
    this.#sentAt = undefined;
    clearTimeout(this.#heartbeat);
    clearTimeout(this.#timeout);
    // Close code 1000 ends the session. A custom code allows resumption
    socket?.close(keepSession ? 4200 : 1000);
    if (wasConnected) this.#options.onDisconnect(code);
  }

  #beat(interval: number, wait = interval) {
    this.#heartbeat = setTimeout(() => {
      // A missing heartbeat acknowledgement signals a stalled connection
      if (!this.#isAcknowledged) return this.#restart();

      this.#isAcknowledged = false;
      this.#sendHeartbeat();
      this.#beat(interval);
    }, wait);
  }

  #sendHeartbeat() {
    // Answers do not say which heartbeat they are for, so time the oldest one waiting
    this.#sentAt ??= performance.now();
    this.#send({ op: GatewayOpcodes.Heartbeat, d: this.#session?.sequence ?? null });
  }

  #send(payload: GatewaySendPayload) {
    if (this.#socket?.readyState === WebSocket.OPEN) this.#socket.send(JSON.stringify(payload));
  }
}
