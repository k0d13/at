import { Client, DetachedPluginError, Payload, Plugin } from 'atsomeone';
import { GatewayDispatchEvents } from 'discord-api-types/v10';
import { handlers, type RawEvents } from '#/gateway/events.js';
import type { Gateway } from '#/gateway/gateway.js';
import { Signer } from './signer.js';

export namespace RelayedEvents {
  /** Listener arguments for relayed events, matching the gateway. */
  export type Events = Pick<Gateway.Events, keyof RawEvents>;

  /** HTTP endpoint configuration. */
  export interface Options {
    /** Request path to match, such as `/relay`. Defaults to all paths. */
    path?: `/${string}`;
  }
}

/**
 * Receives events forwarded by `Relay`. Listeners receive the same arguments as gateway listeners.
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
 * return client.handle(request, ctx);
 * ```
 */
export class RelayedEvents extends Plugin<RelayedEvents.Events, 'relaySecret'> {
  /** Gateway event names available through the relay, excluding `Raw` and those about shards. */
  static readonly Events = GatewayDispatchEvents;

  readonly #options: RelayedEvents.Options;
  #client?: Client<[RelayedEvents]>;
  #signer?: Signer;

  constructor(options: RelayedEvents.Options = {}) {
    super();
    this.#options = options;
  }

  /** Attaches the plugin during client construction. */
  setup(client: Client<[RelayedEvents]>) {
    this.#client = client;
  }

  override accepts(data: object, request: Request) {
    const { path = new URL(request.url).pathname } = this.#options;
    return new URL(request.url).pathname === path && 'relayed' in data;
  }

  override async handle(request: Request, context: Plugin.RequestContext): Promise<Response> {
    const client = this.#client;
    if (!client) throw new DetachedPluginError({ plugin: 'RelayedEvents' });

    this.#signer ??= new Signer(client.env.get('relaySecret', true));
    const body = await request.text();
    if (!(await this.#signer.verify(request.headers, body)))
      return new Response(null, { status: 401 });

    const { relayed, data } = JSON.parse(body);
    // Acknowledge before listeners finish so slow or failed listeners do not trigger redelivery
    context.waitUntil(
      this.#emit(client, relayed, data).catch((error) => client.emit(Client.Events.Error, error)),
    );
    return new Response(null, { status: 204 });
  }

  async #emit(client: Client<[RelayedEvents]>, event: keyof RawEvents, data: unknown) {
    const handler = Reflect.get(handlers, event);
    // The relay filters out initial guild loads, so the loading set is always empty
    const args = handler ? handler(client, data, new Set()) : [Payload.read(data)];
    await client.emit(event, ...(args as any));
  }
}
