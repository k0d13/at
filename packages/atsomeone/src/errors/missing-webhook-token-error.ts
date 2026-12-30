import type { Snowflake } from 'discord-api-types/v10';
import { SomeoneError } from './someone-error.js';

/** The webhook has no token, which message operations need. */
export class MissingWebhookTokenError extends SomeoneError {
  constructor(readonly data: { webhookId: Snowflake }) {
    super(`Webhook ${data.webhookId} requires a token for message operations`);
  }
}
