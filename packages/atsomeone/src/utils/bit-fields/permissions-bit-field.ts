import { PermissionFlagsBits } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

/** Permissions. With `Administrator`, `has` is true for all of them. */
export class PermissionsBitField extends BitField<bigint> {
  // Administrators can do everything
  override has(...bits: BitField.Resolvable<bigint>[]) {
    return super.has(PermissionFlagsBits.Administrator) || super.has(...bits);
  }

  /** Get which of these are not held, which is none for an administrator. */
  missing(...bits: BitField.Resolvable<bigint>[]) {
    return this.has(...bits)
      ? new PermissionsBitField()
      : new PermissionsBitField(bits).remove(this);
  }

  // For people to read, such as "Ban Members, Manage Server"
  override toString() {
    // Some have an old name too, which comes first, so the new one replaces it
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
