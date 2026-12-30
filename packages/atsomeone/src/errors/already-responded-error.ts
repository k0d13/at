import type { BaseInteraction } from '#/structures/interactions/base-interaction.js';
import { SomeoneError } from './someone-error.js';

/** The interaction already has an initial response. */
export class AlreadyRespondedError extends SomeoneError {
  constructor(readonly data: { interaction: BaseInteraction.Summary }) {
    super(`Interaction ${data.interaction.id} can only receive one initial response`);
  }
}
