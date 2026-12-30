import { WebhookEvents } from '@atsomeone/http/webhook-events';
import { Event } from 'ateveryone';

/** An event that Discord can send over HTTP. */
export class Installed extends Event<WebhookEvents> {
  readonly name = WebhookEvents.Events.ApplicationAuthorized;

  async run(...[user]: Event.Args<Installed>) {
    await user.send('Thanks for adding me, try /remind');
  }
}
