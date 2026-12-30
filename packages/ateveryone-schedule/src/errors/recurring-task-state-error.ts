import { EveryoneError } from 'ateveryone';

/** A recurring task declares state. */
export class RecurringTaskStateError extends EveryoneError {
  constructor(readonly data: { taskId: string; schedule: string; fields: string[] }) {
    super(
      `Recurring task "${data.taskId}" cannot declare state because scheduled runs receive no arguments`,
    );
  }
}
