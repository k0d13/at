import { PermissionFlagsBits } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

/** Permission flags. With `Administrator`, `has` returns `true` for every permission. */
export class PermissionsBitField extends BitField<bigint> {
  static get '~all'() {
    return new PermissionsBitField(Object.values(PermissionFlagsBits));
  }

  override has(...bits: BitField.Resolvable<bigint>[]) {
    return super.has(PermissionFlagsBits.Administrator) || super.has(...bits);
  }

  /** Returns the requested permissions that are missing. Administrators have all permissions. */
  missing(...bits: BitField.Resolvable<bigint>[]) {
    return this.has(...bits)
      ? new PermissionsBitField()
      : new PermissionsBitField(bits).remove(this);
  }

  // Format permission names for display, for example "Ban Members, Manage Server"
  override toString() {
    // Later names replace legacy aliases for the same permission bit
    const names = new Map(Object.entries(PermissionFlagsBits).map(([name, bit]) => [bit, name]));

    return [...names]
      .filter(([bit]) => super.has(bit))
      .map(([, name]) => {
        return name
          .replace('ModerateMembers', 'TimeoutMembers')
          .replace('Guild', 'Server')
          .replace(/(?<=[a-z])(?=[A-Z])|(?=[A-Z][a-z])\B/g, ' ');
      })
      .join(', ');
  }
}
