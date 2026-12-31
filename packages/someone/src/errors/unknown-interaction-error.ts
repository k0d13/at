import type { Snowflake } from 'discord-api-types/v10';
import { SomeoneError } from './someone-error.js';

/** Discord sent an interaction type that this version does not recognise. */
export class UnknownInteractionError extends SomeoneError {
  constructor(readonly data: { interactionId: Snowflake; type: number }) {
    super(`Unknown interaction type ${data.type}`);
  }
}
