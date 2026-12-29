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
  /** What an interaction is known to have after `UserPermissions`. */
  export interface Proof {
    /** Server it was used in */
    guild: Guild | PartialGuild;
    /** Whoever used it, as a member of that server */
    member: GuildMember | PartialGuildMember;
  }
}

/**
 * Stops a use unless the user has some permissions in the channel.
 *
 * Nobody passes outside of a server. It does not look at whose role is higher.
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
  /** What the user has to be allowed to do in the channel. */
  abstract readonly permissions: BitField.Resolvable<bigint>;

  /** Those the user lacks, set before `denied` is called. */
  missing = new PermissionsBitField();

  /** Carry on if the user has the permissions, or else call `denied`. */
  run(interaction: RepliableInteraction, next: Middleware.Next) {
    const { memberPermissions } = interaction;
    if (memberPermissions?.has(this.permissions)) return next();

    this.missing = (memberPermissions ?? new PermissionsBitField()).missing(this.permissions);
    return this.denied(interaction);
  }

  /** What to do without them, such as reply with what is missing. */
  abstract denied(interaction: RepliableInteraction): unknown;
}
