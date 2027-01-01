import { SomeoneError } from './someone-error.js';

/** The client or one of its plugins was created without a credential it needs. */
export class MissingCredentialError extends SomeoneError {
  constructor(readonly data: { feature: string; credential: string }) {
    super(`${data.feature} requires a value for "${data.credential}"`);
  }
}
