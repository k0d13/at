import { EveryoneError } from 'ateveryone';

/** Two tasks share an ID. */
export class DuplicateTaskError extends EveryoneError {
  constructor(readonly data: { taskId: string; classes: string[] }) {
    super(`Duplicate task ID "${data.taskId}"`);
  }
}
