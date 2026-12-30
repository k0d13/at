import { EveryoneError } from 'ateveryone';

/** The scheduler does not have the task. */
export class UnknownTaskError extends EveryoneError {
  constructor(readonly data: { task: string; key?: string; registered?: string[] }) {
    super(`Task "${data.task}" is not registered. Add it to the tasks list in Schedule`);
  }
}
