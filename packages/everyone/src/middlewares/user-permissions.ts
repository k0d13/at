import {
  type BitField,
  type Guild,
  type GuildMember,
  type PartialGuild,
  type PartialGuildMember,
  PermissionsBitField,
  type RepliableInteraction,
} from 'atsomeone';
import { Middleware } from './middleware.js';

export namespace UserPermissions {
  /** Interaction properties guaranteed by `UserPermissions`. */
  export interface Proof {
    /** Guild where the interaction occurred. */
    guild: Guild | PartialGuild;
    /** Guild member who triggered the interaction. */
    member: GuildMember | PartialGuildMember;
  }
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
 *   async denied(interaction: RepliableInteraction) {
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
  run(interaction: RepliableInteraction, next: Middleware.Next) {
    const { memberPermissions } = interaction;
    if (memberPermissions?.has(this.permissions)) return next();

    this.missing = (memberPermissions ?? new PermissionsBitField()).missing(this.permissions);
    return this.denied(interaction);
  }

  /** Handles a failed permission check. Read `missing` for the permissions to report. */
  abstract denied(interaction: RepliableInteraction): unknown;
}
