import { EveryoneError } from 'ateveryone';

/** A required field is missing from the task's state. */
export class MissingTaskStateError extends EveryoneError {
  constructor(readonly data: { taskId: string; field: string; given: string[] }) {
    super(`Task "${data.taskId}" is missing the required state field "${data.field}"`);
  }
}
