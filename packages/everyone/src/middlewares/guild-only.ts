import {
  type Guild,
  type GuildMember,
  MissingGuildError,
  type PartialGuild,
  type PartialGuildMember,
  type RepliableInteraction,
} from 'atsomeone';
import { Middleware } from './middleware.js';

export namespace GuildOnly {
  /** Interaction properties guaranteed by `GuildOnly`. */
  export interface Proof {
    /** Guild where the interaction occurred. */
    guild: Guild | PartialGuild;
    /** Guild member who triggered the interaction. */
    member: GuildMember | PartialGuildMember;
  }
}

/**
 * Requires a guild. For buttons, menus, views and modals that are only ever sent in one, as Discord
 * cannot restrict them like a command's `contexts`.
 *
 * Use it directly if the action should never appear elsewhere. To reply instead of throwing, extend
 * it with `denied`.
 *
 * @example
 * ```ts
 * class ServersOnly extends GuildOnly {
 *   override async denied(interaction: RepliableInteraction) {
 *     await interaction.reply('This only works in servers');
 *   }
 * }
 * ```
 */
export class GuildOnly extends Middleware<GuildOnly.Proof> {
  /** Continues if the interaction is in a guild. Otherwise calls `denied`. */
  run(interaction: RepliableInteraction, next: Middleware.Next, target: Middleware.Target) {
    if (interaction.guild && interaction.member) return next();
    return this.denied(interaction, target);
  }

  /**
   * Handles an interaction outside a guild.
   *
   * @throws Unless overridden, as the action was sent somewhere it can't work.
   */
  denied(interaction: RepliableInteraction, target: Middleware.Target): unknown {
    throw new MissingGuildError({ feature: target.constructor.name, id: interaction.id });
  }
}
