import { EveryoneError } from 'ateveryone';

/** The run date is invalid. */
export class InvalidTaskDateError extends EveryoneError {
  constructor(readonly data: { taskId: string }) {
    super(`Task "${data.taskId}" requires a valid run date`);
  }
}
