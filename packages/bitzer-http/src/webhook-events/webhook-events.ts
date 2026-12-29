import type { Client, Plugin } from 'bitzer';
import { type APIWebhookEvent, ApplicationWebhookType } from 'discord-api-types/v10';
import { HttpPlugin } from '#/http-plugin.js';
import { names } from './events.js';
import { handlers } from './handlers.js';

export namespace WebhookEvents {
  /** The webhook events, each with what its listeners get. */
  export type Events = { [Name in keyof typeof handlers]: ReturnType<(typeof handlers)[Name]> };
}

/**
 * Receives webhook events over HTTP.
 *
 * Discord repeats an event if a listener throws or takes over three seconds, so expect duplicates.
 *
 * @example
 * ```ts
 * const client = new Client({
 *   env: { token: env.DISCORD_TOKEN, publicKey: env.DISCORD_PUBLIC_KEY },
 *   plugins: [new WebhookEvents()],
 * });
 *
 * client.on('entitlementCreate', (entitlement) => console.log(entitlement.id));
 *
 * return client.plugin(WebhookEvents).handle(request, ctx);
 * ```
 */
export class WebhookEvents extends HttpPlugin<WebhookEvents.Events> {
  // Interactions have an application id too, but these never have a token
  override accepts(data: object) {
    return 'application_id' in data && !('token' in data);
  }

  protected async receive(
    client: Client<[WebhookEvents]>,
    data: APIWebhookEvent,
    context: Plugin.RequestContext,
  ) {
    if (data.type === ApplicationWebhookType.Event) {
      const name = names.get(data.event.type);
      if (name) {
        const handler = handlers[name] as (client: Client, data: unknown) => any;
        const listeners = client.emit(name, ...handler(client, data.event.data));
        context.waitUntil(listeners);
        // Discord sends the event again if this fails or takes over three seconds
        await listeners;
      }
    }

    return new Response(null, { status: 204 });
  }
}
