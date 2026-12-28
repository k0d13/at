import { type Client, Plugin } from 'bitzer';
import { Gateway } from '#/gateway.js';
import type { RelayedEvents } from './relayed-events.js';
import { Signer } from './signer.js';

export namespace Relay {
  export interface Options {
    // Where the bot with RelayedEvents is
    url: string | URL;
    // Only these are sent, as each one is a request
    events: readonly (keyof RelayedEvents.Events)[];
  }
}

// Goes beside a Gateway, and sends what it gets to a bot that cannot keep a connection open
export class Relay extends Plugin<{}, 'relaySecret'> {
  readonly #options: Relay.Options;

  constructor(options: Relay.Options) {
    super();
    this.#options = options;
  }

  setup(client: Client<readonly Plugin<{}, 'relaySecret'>[]>) {
    const gateway = client.plugins.find((plugin) => plugin instanceof Gateway);
    if (!gateway) throw new Error('Relay needs the Gateway plugin on the same client');

    const signer = new Signer(client.env.get('relaySecret', true));
    const events = new Set<string>(this.#options.events);
    gateway['~forward'](async (event, data) => {
      if (events.has(event)) await this.#send(signer, event, data);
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

        cause = new Error(`It answered with status ${status}`);
        // The rest would only be turned away again
        if (status < 500 && status !== 429) break;
      } catch (error) {
        cause = error;
      }
    }

    throw new Error(`Could not relay ${event}`, { cause });
  }

  async #post(signer: Signer, body: string) {
    const response = await fetch(this.#options.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(await signer.sign(body)) },
      body,
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
    });
    // Left unread, it would hold on to the connection
    await response.body?.cancel();
    return response.status;
  }
}
