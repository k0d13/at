import { EveryoneError } from './everyone-error.js';

/** The user or the bot lacks permissions, and the middleware that checked has no `denied`. */
export class MissingPermissionsError extends EveryoneError {
  constructor(readonly data: { target: string; who: 'user' | 'bot'; missing: string }) {
    super(`${data.target} requires the ${data.who} to have ${data.missing}`);
  }
}
