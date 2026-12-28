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
  export type Events = {
    [K in keyof RawEvents]: K extends keyof typeof handlers
      ? ReturnType<(typeof handlers)[K]>
      : [data: Payload.Read<RawEvents[K]>];
  } & {
    // From a listener that threw, or the connection. Without a listener for it, these are thrown
    error: [error: unknown];
  };

  export type Forward = (event: keyof RawEvents, data: unknown) => Promise<void>;

  export interface Options {
    intents: GatewayIntentBits | 0;
  }
}

export class Gateway extends Plugin<Gateway.Events, 'token'> {
  readonly #options: Gateway.Options;
  readonly #loading = new Set<string>();
  readonly #forwards: Gateway.Forward[] = [];
  #client?: Client<[Gateway]>;
  #shards: readonly Shard[] = [];
  #starting: Promise<readonly Shard[]> | undefined;
  #refusal: Error | undefined;
  #isConnected = false;

  constructor(options: Gateway.Options) {
    super();
    this.#options = options;
  }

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

  async destroy() {
    await this.#starting?.catch(() => {});
    for (const shard of this.#shards) shard.close();
    this.#shards = [];
    this.#isConnected = false;
  }

  // For plugins that pass events on as Discord sent them, such as a relay
  '~forward'(forward: Gateway.Forward) {
    this.#forwards.push(forward);
  }

  async #start(client: Client<[Gateway]>) {
    const info = new GatewayInfo(client);
    const { shards: count } = await info.fetch();

    return Array.from({ length: count }, (_, id) => {
      return new Shard(client, {
        id,
        count,
        info,
        intents: this.#options.intents,
        onDispatch: (payload) => void this.#dispatch(client, payload),
        onError: (error) => void this.#fail(client, error),
        onRefused: (error) => void this.#refuse(client, error),
      });
    });
  }

  // Trying again without changing anything would only use up the bot's new sessions
  async #refuse(client: Client<[Gateway]>, error: Error) {
    this.#refusal = error;
    for (const shard of this.#shards) shard.close();
    this.#shards = [];

    // Before that, connect throws it
    if (this.#isConnected) await this.#fail(client, error);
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
