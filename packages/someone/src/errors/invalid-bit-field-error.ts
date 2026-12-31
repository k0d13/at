import { SomeoneError } from './someone-error.js';

/** The value cannot be converted to a bit field. */
export class InvalidBitFieldError extends SomeoneError {
  constructor(readonly data: { value: unknown }) {
    super(`Invalid bit field value "${String(data.value)}"`);
  }
}
