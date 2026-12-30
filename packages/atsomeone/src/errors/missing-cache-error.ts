import { SomeoneError } from './someone-error.js';

/** The client does not cache a resource that a feature needs. */
export class MissingCacheError extends SomeoneError {
  constructor(readonly data: { feature: string; limit: string; limits: object }) {
    super(`${data.feature} requires a \`${data.limit}\` cache limit on the client`);
  }
}
