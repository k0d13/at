import { EveryoneError } from 'ateveryone';

/** A field of the task's state has a value it does not allow, such as after its list changed. */
export class InvalidTaskStateError extends EveryoneError {
  constructor(readonly data: { taskId: string; field: string; value: unknown }) {
    super(
      `Task "${data.taskId}" does not allow the value given for the state field "${data.field}"`,
    );
  }
}
