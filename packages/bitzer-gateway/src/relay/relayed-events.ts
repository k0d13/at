import { type Client, Payload, Plugin } from 'bitzer';
import type { RawEvents } from '#/events.js';
import type { Gateway } from '#/gateway.js';
import { handlers } from '#/handlers.js';
import { Signer } from './signer.js';

export namespace RelayedEvents {
  export type Events = Omit<Gateway.Events, 'error'>;
}

// Listeners get the same as they would from the gateway
export class RelayedEvents extends Plugin<RelayedEvents.Events, 'relaySecret'> {
  #client?: Client<[RelayedEvents]>;
  #signer?: Signer;

  setup(client: Client<[RelayedEvents]>) {
    this.#client = client;
  }

  override accepts(data: object) {
    return 'relayed' in data;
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
