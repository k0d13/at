import { EveryoneError } from './everyone-error.js';

/** The action's stored state does not match its fields, such as after they changed. */
export class WrongActionStateError extends EveryoneError {
  constructor(
    readonly data: {
      actionId: string;
      customId: string;
      fields: string[];
      values: string[];
    },
  ) {
    super(
      `Action "${data.actionId}" expected ${data.fields.length} state fields but received ${data.values.length}`,
    );
  }
}
