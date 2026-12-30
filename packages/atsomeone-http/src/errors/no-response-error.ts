import { type BaseInteraction, SomeoneError } from 'atsomeone';

/** No listener sent an initial response to the interaction. */
export class NoResponseError extends SomeoneError {
  constructor(readonly data: { interaction: BaseInteraction.Summary }) {
    super(`No listener sent an initial response to interaction ${data.interaction.id}`);
  }
}
