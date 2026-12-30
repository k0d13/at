import type { Snowflake } from 'discord-api-types/v10';
import { SomeoneError } from './someone-error.js';

/** Discord sent a command type that this version does not recognise. */
export class UnknownCommandError extends SomeoneError {
  constructor(readonly data: { interactionId: Snowflake; name: string; type: number }) {
    super(`Unknown application command type ${data.type}`);
  }
}
