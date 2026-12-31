import { EveryoneError } from './everyone-error.js';

/** The action's stored state does not match its fields, such as after they changed. */
export class WrongActionStateError extends EveryoneError {
  constructor(
    readonly data: {
      actionId: string;
      customId: string;
      fields: string[];
      /** One for each field, where `undefined` was left out. Those left out at the end are missing. */
      values: (string | undefined)[];
      /** Field that is missing or no longer allows its value. `undefined` if there are too many values. */
      field: string | undefined;
    },
  ) {
    super(
      data.field === undefined
        ? `Action "${data.actionId}" has ${data.fields.length} state fields but received ${data.values.length} values`
        : `Action "${data.actionId}" received a missing or invalid value for the state field "${data.field}"`,
    );
  }
}
