import { EveryoneError } from 'ateveryone';

/** The scheduler has no store and the app is not connected. */
export class MissingTaskStoreError extends EveryoneError {
  constructor(readonly data: { tasks: string[] }) {
    super('Task storage is unavailable. Configure a store on Schedule or connect the app first');
  }
}
