import { SomeoneError } from './someone-error.js';

/** A submitted modal has no field with the custom ID. */
export class MissingFieldError extends SomeoneError {
  constructor(readonly data: { field: string; given: string[] }) {
    super(`The modal has no field "${data.field}"`);
  }
}
