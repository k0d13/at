import { type BitField, PermissionsBitField, type RepliableInteraction } from 'atsomeone';
import { MissingPermissionsError } from '#/errors/missing-permissions-error.js';
import { Middleware } from './middleware.js';

/**
 * Checks the bot's channel permissions before running a handler. Override `denied` to respond when
 * permissions are missing.
 */
export abstract class BotPermissions extends Middleware {
  /** Required bot permissions in the current channel. */
  abstract readonly permissions: BitField.Resolvable<bigint>;

  /** Bot permissions missing from the channel, populated before `denied` runs. */
  missing = new PermissionsBitField();

  /** Continues if the bot has all required permissions. Otherwise calls `denied`. */
  run(interaction: RepliableInteraction, next: Middleware.Next, target: Middleware.Target) {
    const { appPermissions } = interaction;
    if (appPermissions.has(this.permissions)) return next();

    this.missing = appPermissions.missing(this.permissions);
    return this.denied(interaction, target);
  }

  /**
   * Handles a failed permission check. Read `missing` for the permissions to report.
   *
   * @throws Unless overridden.
   */
  denied(_interaction: RepliableInteraction, target: Middleware.Target): unknown {
    throw new MissingPermissionsError({
      target: target.constructor.name,
      who: 'bot',
      missing: this.missing.toString(),
    });
  }
}
