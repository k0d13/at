import { SomeoneError } from './someone-error.js';

/** A plugin was used before it was added to a client. */
export class DetachedPluginError extends SomeoneError {
  constructor(readonly data: { plugin: string }) {
    super(`Add ${data.plugin} to a client before using it`);
  }
}
