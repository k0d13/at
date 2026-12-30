import type { Snowflake } from 'discord-api-types/v10';
import { SomeoneError } from './someone-error.js';

/** A feature needs a resource that belongs to a guild. */
export class MissingGuildError extends SomeoneError {
  constructor(readonly data: { feature: string; id: Snowflake }) {
    super(`${data.feature} requires a guild`);
  }
}
