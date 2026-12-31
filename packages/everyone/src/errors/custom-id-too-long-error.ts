import { EveryoneError } from './everyone-error.js';

/** The action's ID and state exceed Discord's limit of 100 characters. */
export class CustomIdTooLongError extends EveryoneError {
  constructor(readonly data: { actionId: string; customId: string }) {
    super(
      `The custom ID for action "${data.actionId}" is ${data.customId.length} characters long. Discord allows at most 100`,
    );
  }
}
