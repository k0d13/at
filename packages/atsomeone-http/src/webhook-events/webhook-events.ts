import { Client, type Plugin } from 'atsomeone';
import { type APIWebhookEvent, ApplicationWebhookType } from 'discord-api-types/v10';
import { HttpPlugin } from '#/http-plugin.js';
import { Events, handlers } from './events.js';

export namespace WebhookEvents {
  /** Listener arguments for each webhook event. */
  export type Events = { [Name in keyof typeof handlers]: ReturnType<(typeof handlers)[Name]> };
}

/**
 * Receives Discord webhook events over HTTP. Discord may redeliver an event if a listener throws or
 * takes longer than three seconds.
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
 * return client.handle(request, ctx);
 * ```
 */
export class WebhookEvents extends HttpPlugin<WebhookEvents.Events> {
  /** Event names available to `client.on` through this plugin. */
  static readonly Events = Events;

  // Interactions also have an application ID. Only interactions include a token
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
      // Discord may send event types this version does not recognise
      if (handler) {
        const status = client
          .emit(type as keyof WebhookEvents.Events, ...handler(client, raw))
          .then(() => 204)
          .catch(async (error) => {
            await client.emit(Client.Events.Error, error);
            return 500;
          });
        context.waitUntil(status);
        // Discord retries failed deliveries and responses that take longer than three seconds
        return new Response(null, { status: await status });
      }
    }

    return new Response(null, { status: 204 });
  }
}
