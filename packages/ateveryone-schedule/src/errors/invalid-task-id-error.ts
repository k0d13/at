import { EveryoneError } from 'ateveryone';

/** The task ID contains a colon. */
export class InvalidTaskIdError extends EveryoneError {
  constructor(readonly data: { taskId: string; class: string }) {
    super(`Task ID "${data.taskId}" cannot contain a colon`);
  }
}
