import type { Client, Plugin } from 'atsomeone';
import { type APIWebhookEvent, ApplicationWebhookType } from 'discord-api-types/v10';
import { HttpPlugin } from '#/http-plugin.js';
import { Events, handlers } from './events.js';

export namespace WebhookEvents {
  /** What listeners get for each webhook event. */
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
 * client.on(WebhookEvents.Events.EntitlementCreate, (entitlement) => console.log(entitlement.id));
 *
 * return client.plugin(WebhookEvents).handle(request, ctx);
 * ```
 */
export class WebhookEvents extends HttpPlugin<WebhookEvents.Events> {
  /** The events this adds to a client, for `client.on`. */
  static readonly Events = Events;

  // Interactions have an application id too, but these never have a token
  protected recognises(data: object) {
    return 'application_id' in data && !('token' in data);
  }

  protected async receive(
    client: Client<[WebhookEvents]>,
    data: APIWebhookEvent,
    context: Plugin.RequestContext,
  ) {
    if (data.type === ApplicationWebhookType.Event) {
      const { type, data: raw } = data.event;
      const handler = Reflect.get(handlers, type);
      // Discord could add some that are not known here yet
      if (handler) {
        const listeners = client.emit(type as keyof WebhookEvents.Events, ...handler(client, raw));
        context.waitUntil(listeners);
        // Discord sends the event again if this fails or takes over three seconds
        await listeners;
      }
    }

    return new Response(null, { status: 204 });
  }
}
