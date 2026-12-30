import { EveryoneError } from './everyone-error.js';

/** Two commands share a name. */
export class DuplicateCommandError extends EveryoneError {
  constructor(readonly data: { command: string; classes: string[] }) {
    super(`Duplicate command "${data.command}"`);
  }
}
