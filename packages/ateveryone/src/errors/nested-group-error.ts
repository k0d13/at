import { EveryoneError } from './everyone-error.js';

/** A command group is nested too deeply. */
export class NestedGroupError extends EveryoneError {
  constructor(readonly data: { group: string; class: string }) {
    super(`Command group "${data.group}" exceeds the limit of one nested group`);
  }
}
