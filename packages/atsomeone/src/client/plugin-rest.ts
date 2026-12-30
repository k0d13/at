import { REST, type ResponseLike, type RESTOptions } from '@discordjs/rest';
import type { Client } from './client.js';
import type { Plugin } from './plugin.js';

/** Sends Discord API requests through the `request` hooks of the client's plugins. */
export class PluginRest extends REST {
  readonly #client: Client;

  constructor(client: Client, options: Partial<RESTOptions>) {
    // Workers cannot start timers outside a request, so the client sweeps manually
    super({ version: '10', hashSweepInterval: 0, handlerSweepInterval: 0, ...options });
    this.#client = client;
  }

  // Wrap the queue so hooks can change the route and see time spent waiting for rate limits
  override async queueRequest(request: Plugin.ApiRequest) {
    // REST types responses with undici, which conflicts with each runtime's own types
    let wrapped = () => super.queueRequest(request) as unknown as Promise<Plugin.ApiResponse>;
    // Wrap from right to left so the first plugin runs outermost
    for (const plugin of this.#client.plugins.toReversed()) {
      if (!plugin.request) continue;
      const next = wrapped;
      wrapped = async () => plugin.request!(request, next);
    }

    return wrapped() as unknown as Promise<ResponseLike>;
  }
}
