import type { Snowflake } from 'discord-api-types/v10';
import { SomeoneError } from './someone-error.js';

/** The resource belongs to a different guild. */
export class WrongGuildError extends SomeoneError {
  constructor(
    readonly data: {
      resource: 'channel' | 'member' | 'role';
      id: Snowflake;
      expected: Snowflake;
      actual: Snowflake | undefined;
    },
  ) {
    super(`The ${data.resource} ${data.id} does not belong to guild ${data.expected}`);
  }
}
