import { EveryoneError } from 'ateveryone';

/** The task's client was used outside a run. */
export class MissingTaskClientError extends EveryoneError {
  constructor(readonly data: { taskId: string }) {
    super(`Task "${data.taskId}" has no client yet. Access the client in run()`);
  }
}
