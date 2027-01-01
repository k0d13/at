import { type BitField, PermissionsBitField, type RepliableInteraction } from 'atsomeone';
import { MissingPermissionsError } from '#/errors/missing-permissions-error.js';
import type { GuildOnly } from './guild-only.js';
import { Middleware } from './middleware.js';

export namespace UserPermissions {
  /** Interaction properties guaranteed by `UserPermissions`. */
  export type Proof = GuildOnly.Proof;
}

/**
 * Checks the caller's channel permissions. Rejects interactions outside a guild. Role hierarchy
 * requires a separate check.
 *
 * @example
 * ```ts
 * class ModeratorsOnly extends UserPermissions {
 *   permissions = PermissionFlagsBits.BanMembers;
 *
 *   override async denied(interaction: RepliableInteraction) {
 *     await interaction.reply(`You need ${this.missing}`);
 *   }
 * }
 * ```
 */
export abstract class UserPermissions extends Middleware<UserPermissions.Proof> {
  /** Required user permissions in the current channel. */
  abstract readonly permissions: BitField.Resolvable<bigint>;

  /** User permissions missing from the channel, populated before `denied` runs. */
  missing = new PermissionsBitField();

  /** Continues if the caller has all required permissions. Otherwise calls `denied`. */
  run(interaction: RepliableInteraction, next: Middleware.Next, target: Middleware.Target) {
    const { memberPermissions } = interaction;
    if (memberPermissions?.has(this.permissions)) return next();

    this.missing = (memberPermissions ?? new PermissionsBitField()).missing(this.permissions);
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
      who: 'user',
      missing: this.missing.toString(),
    });
  }
}
