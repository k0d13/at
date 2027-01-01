import { SomeoneError } from './someone-error.js';

/** A modal field was read as the wrong type. */
export class WrongFieldTypeError extends SomeoneError {
  constructor(readonly data: { field: string; actual: string; expected: string[] }) {
    super(
      `Modal field "${data.field}" has type ${data.actual}. Expected ${data.expected.join(' or ')}`,
    );
  }
}
