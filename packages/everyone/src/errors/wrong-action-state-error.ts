import { EveryoneError } from './everyone-error.js';

/** The action's stored state does not match its fields, such as after they changed. */
export class WrongActionStateError extends EveryoneError {
  constructor(
    readonly data: {
      actionId: string;
      customId: string;
      fields: string[];
      values: string[];
      /** Field that no longer allows its value, or `undefined` if the number of fields changed. */
      field: string | undefined;
    },
  ) {
    super(
      data.field === undefined
        ? `Action "${data.actionId}" expected ${data.fields.length} state fields but received ${data.values.length}`
        : `Action "${data.actionId}" does not allow the value it received for the state field "${data.field}"`,
    );
  }
}
