import { type Client, Plugin } from 'atsomeone';
import { Gateway } from '#/gateway.js';
import type { RelayedEvents } from './relayed-events.js';
import { Signer } from './signer.js';

export namespace Relay {
  /** Relay destination and event selection. */
  export interface Options {
    /** HTTP endpoint running the `RelayedEvents` plugin. */
    url: string | URL;
    /** Event names to forward. Each event generates one HTTP request. */
    events: readonly (keyof RelayedEvents.Events)[];
  }
}

/**
 * Forwards selected gateway events to an HTTP endpoint.
 *
 * Delivery can fail after four attempts. Events may arrive out of order or more than once.
 *
 * @example
 * ```ts
 * const client = new Client({
 *   env: { token: process.env.DISCORD_TOKEN, relaySecret: process.env.RELAY_SECRET },
 *   plugins: [
 *     new Gateway({ intents: GatewayIntentBits.GuildMembers }),
 *     new Relay({ url: 'https://bot.example.com', events: [Gateway.Events.GuildMemberAdd] }),
 *   ],
 * });
 *
 * client.on(Gateway.Events.Error, console.error); // Such as when an event could not be sent
 * await client.connect();
 * ```
 */
export class Relay extends Plugin<{}, 'relaySecret'> {
  readonly #options: Relay.Options;

  constructor(options: Relay.Options) {
    super();
    this.#options = options;
  }

  /**
   * Starts forwarding events from the client's gateway.
   *
   * @throws If the client lacks `Gateway` or `relaySecret`.
   */
  setup(client: Client<[Gateway, Relay]>) {
    const gateway = client.plugins.find((plugin) => plugin instanceof Gateway);
    if (!gateway) throw new Error('Relay requires Gateway on the same client');

    const signer = new Signer(client.env.get('relaySecret', true));
    const events = new Set<string>(this.#options.events);
    client.on(Gateway.Events.Raw, async (payload) => {
      if (!events.has(payload.t) || gateway['~isLoading'](payload)) return;
      await this.#send(signer, payload.t, payload.d);
    });
  }

  async #send(signer: Signer, event: string, data: unknown) {
    const body = JSON.stringify({ relayed: event, data });
    let cause: unknown;

    for (const seconds of [0, 1, 5, 15]) {
      if (seconds) await new Promise((resolve) => setTimeout(resolve, seconds * 1000));

      try {
        const status = await this.#post(signer, body);
        if (status >= 200 && status < 300) return;

        cause = new Error(`The relay endpoint returned HTTP ${status}`);
        // Retry HTTP failures only for rate limits and server errors
        if (status < 500 && status !== 429) break;
      } catch (error) {
        cause = error;
      }
    }

    throw new Error(`Failed to relay event "${event}"`, { cause });
  }

  async #post(signer: Signer, body: string) {
    const response = await fetch(this.#options.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(await signer.sign(body)) },
      body,
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
    });
    // Release the connection even though the response body is unused
    await response.body?.cancel();
    return response.status;
  }
}
