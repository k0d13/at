/**
 * Base of every error thrown by the app, its handlers and the official app plugins.
 *
 * Errors are logged, so `data` never holds whole resources. Errors from the client extend
 * `SomeoneError`.
 */
export abstract class EveryoneError extends Error {
  /** Details for debugging, depending on the class. */
  abstract readonly data: object;

  override get name() {
    return this.constructor.name;
  }
}
