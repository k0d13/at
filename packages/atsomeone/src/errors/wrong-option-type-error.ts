import { SomeoneError } from './someone-error.js';

/** A command option was read as the wrong type. */
export class WrongOptionTypeError extends SomeoneError {
  constructor(readonly data: { option: string; actual: string; expected: string }) {
    super(`Command option "${data.option}" has type ${data.actual}. Expected ${data.expected}`);
  }
}
