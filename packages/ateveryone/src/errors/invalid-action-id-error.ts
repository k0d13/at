import { EveryoneError } from './everyone-error.js';

/** The action ID contains a colon. */
export class InvalidActionIdError extends EveryoneError {
  constructor(readonly data: { actionId: string; class: string }) {
    super(`Action ID "${data.actionId}" cannot contain a colon`);
  }
}
