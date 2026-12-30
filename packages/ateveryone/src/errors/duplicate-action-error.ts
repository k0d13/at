import { EveryoneError } from './everyone-error.js';

/** Two actions share an ID. */
export class DuplicateActionError extends EveryoneError {
  constructor(readonly data: { actionId: string; classes: string[] }) {
    super(`Duplicate action ID "${data.actionId}"`);
  }
}
