import type { Snowflake } from 'discord-api-types/v10';
import { SomeoneError } from './someone-error.js';

/** The thread belongs to a different channel. */
export class WrongChannelError extends SomeoneError {
  constructor(
    readonly data: {
      threadId: Snowflake;
      expected: Snowflake;
      actual: Snowflake | null | undefined;
    },
  ) {
    super(`Thread ${data.threadId} does not belong to channel ${data.expected}`);
  }
}
