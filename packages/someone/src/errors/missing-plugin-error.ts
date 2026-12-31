import { SomeoneError } from './someone-error.js';

/** The client lacks a plugin that a feature needs. */
export class MissingPluginError extends SomeoneError {
  constructor(readonly data: { feature: string; plugin: string; installed: string[] }) {
    super(`${data.feature} requires a client with the ${data.plugin} plugin`);
  }
}
