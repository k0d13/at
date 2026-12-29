import type { Client, Plugin } from 'bitzer';
import { type APIWebhookEvent, ApplicationWebhookType } from 'discord-api-types/v10';
import { HttpPlugin } from '#/http-plugin.js';
import { names } from './events.js';
import { handlers } from './handlers.js';

export namespace WebhookEvents {
  export type Events = { [Name in keyof typeof handlers]: ReturnType<(typeof handlers)[Name]> };
}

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
