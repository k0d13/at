import { type Client, Payload, Plugin } from 'atsomeone';
import { GatewayDispatchEvents } from 'discord-api-types/v10';
import { type Events, handlers, type RawEvents } from '#/events.js';
import type { Gateway } from '#/gateway.js';
import { Signer } from './signer.js';

export namespace RelayedEvents {
  /** What listeners get for each event, the same as from the gateway. */
  export type Events = Omit<Gateway.Events, typeof Events.Error>;

  /** Where to receive requests. */
  export interface Options {
    /** The only path to take requests from, such as `/relay`. Any, unless given */
    path?: `/${string}`;
  }
}

/**
 * Receives the events a `Relay` sends. Listeners get the same as they would from the gateway.
 *
 * @example
 * ```ts
 * const client = new Client({
 *   env: { token: env.DISCORD_TOKEN, relaySecret: env.RELAY_SECRET },
 *   plugins: [new RelayedEvents()],
 * });
 *
 * client.on(RelayedEvents.Events.GuildMemberAdd, (member) => console.log(`${member.user} joined`));
 *
 * return client.plugin(RelayedEvents).handle(request, ctx);
 * ```
 */
export class RelayedEvents extends Plugin<RelayedEvents.Events, 'relaySecret'> {
  /** The events a relay can send, for `client.on`. These are the gateway's, but for its errors. */
  static readonly Events = GatewayDispatchEvents;

  readonly #options: RelayedEvents.Options;
  #client?: Client<[RelayedEvents]>;
  #signer?: Signer;

  constructor(options: RelayedEvents.Options = {}) {
    super();
    this.#options = options;
  }

  /** Attach to a client, which calls this as it is made. */
  setup(client: Client<[RelayedEvents]>) {
    this.#client = client;
  }

  override accepts(data: object, request: Request) {
    const { path = new URL(request.url).pathname } = this.#options;
    return new URL(request.url).pathname === path && 'relayed' in data;
  }

  override async handle(request: Request, context: Plugin.RequestContext): Promise<Response> {
    if (!this.#client) throw new Error('Add this plugin to a client before handling requests');

    this.#signer ??= new Signer(this.#client.env.get('relaySecret', true));
    const body = await request.text();
    if (!(await this.#signer.verify(request.headers, body)))
      return new Response(null, { status: 401 });

    const { relayed, data } = JSON.parse(body);
    // Not waited for, or the relay would send it again when a listener throws or is slow
    context.waitUntil(this.#emit(this.#client, relayed, data));
    return new Response(null, { status: 204 });
  }

  async #emit(client: Client<[RelayedEvents]>, event: keyof RawEvents, data: unknown) {
    const handler = Reflect.get(handlers, event);
    // The relay leaves out guilds that are only loading, so there are never any here
    const args = handler ? handler(client, data, new Set()) : [Payload.read(data)];
    await client.emit(event, ...(args as any));
  }
}
