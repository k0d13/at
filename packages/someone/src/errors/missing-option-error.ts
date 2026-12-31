import { SomeoneError } from './someone-error.js';

/** A required command option is missing. */
export class MissingOptionError extends SomeoneError {
  constructor(readonly data: { option: string; given: string[] }) {
    super(`Missing required command option "${data.option}"`);
  }
}
