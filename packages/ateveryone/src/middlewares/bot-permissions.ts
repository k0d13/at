import { type BitField, PermissionsBitField, type RepliableInteraction } from 'atsomeone';
import { Middleware } from './middleware.js';

/**
 * Stops a use unless the bot has some permissions in the channel. Extend it with what to do then.
 */
export abstract class BotPermissions extends Middleware {
  /** What the bot has to be allowed to do in the channel. */
  abstract readonly permissions: BitField.Resolvable<bigint>;

  /** Those the bot lacks, set before `denied` is called. */
  missing = new PermissionsBitField();

  /** Carry on if the bot has the permissions, or else call `denied`. */
  run(interaction: RepliableInteraction, next: Middleware.Next) {
    const { appPermissions } = interaction;
    if (appPermissions.has(this.permissions)) return next();

    this.missing = appPermissions.missing(this.permissions);
    return this.denied(interaction);
  }

  /** What to do without them, such as reply with what is missing. */
  abstract denied(interaction: RepliableInteraction): unknown;
}
