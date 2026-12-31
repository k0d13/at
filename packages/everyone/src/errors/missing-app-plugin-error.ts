import { EveryoneError } from './everyone-error.js';

/** The app and its client lack a plugin that the method needs. */
export class MissingAppPluginError extends EveryoneError {
  constructor(readonly data: { method: string; plugin: string; installed: string[] }) {
    super(`${data.method} requires a plugin such as ${data.plugin}`);
  }
}
