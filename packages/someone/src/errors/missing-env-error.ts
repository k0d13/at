import { SomeoneError } from './someone-error.js';

/** A required environment variable is missing. */
export class MissingEnvError extends SomeoneError {
  constructor(readonly data: { key: string; given: string[] }) {
    super(`Missing required client environment variable "${data.key}"`);
  }
}
