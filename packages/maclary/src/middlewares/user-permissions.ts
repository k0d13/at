import {
  type BitField,
  type Guild,
  type GuildMember,
  type PartialGuild,
  type PartialGuildMember,
  PermissionsBitField,
  type RepliableInteraction,
} from 'bitzer';
import { Middleware } from './middleware.js';

export namespace UserPermissions {
  export interface Proof {
    guild: Guild | PartialGuild;
    member: GuildMember | PartialGuildMember;
  }
}

// What the user has to be allowed to do in the channel. Nobody passes outside of a server
export abstract class UserPermissions extends Middleware<UserPermissions.Proof> {
  abstract readonly permissions: BitField.Resolvable<bigint>;
  missing = new PermissionsBitField();

  run(interaction: RepliableInteraction, next: Middleware.Next) {
    const { memberPermissions } = interaction;
    if (memberPermissions?.has(this.permissions)) return next();

    this.missing = (memberPermissions ?? new PermissionsBitField()).missing(this.permissions);
    return this.denied(interaction);
  }

  // What to do without them, such as reply with what is missing
  abstract denied(interaction: RepliableInteraction): unknown;
}
