import { type BitField, PermissionsBitField, type RepliableInteraction } from 'bitzer';
import type { GuildOnly } from './guild-only.js';
import { Precondition } from './precondition.js';

// What the user has to be allowed to do in the channel. Nobody passes outside of a server
export abstract class UserPermissions extends Precondition<GuildOnly.Proof> {
  abstract readonly permissions: BitField.Resolvable<bigint>;
  missing = new PermissionsBitField();

  check({ memberPermissions }: RepliableInteraction) {
    this.missing = (memberPermissions ?? new PermissionsBitField()).missing(this.permissions);
    return memberPermissions?.has(this.permissions) ?? false;
  }

  static with(...permissions: BitField.Resolvable<bigint>[]): new () => UserPermissions {
    return class extends UserPermissions {
      permissions = permissions;
    };
  }
}
