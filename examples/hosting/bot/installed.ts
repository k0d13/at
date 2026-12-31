import { WebhookEvents } from '@atsomeone/http/webhook-events';
import { Event } from 'ateveryone';

/** Handles installation events delivered over HTTP. */
export class Installed extends Event<WebhookEvents> {
  readonly name = WebhookEvents.Events.ApplicationAuthorized;

  async run(...[user]: Event.Args<Installed>) {
    await user.send('Thanks for adding me! Use /remind to set a reminder.');
  }
}
