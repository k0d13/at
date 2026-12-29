import {
  type GuildMemberFlags,
  type MessageFlags,
  PermissionFlagsBits,
  type RoleFlags,
  type SKUFlags,
  type UserFlags,
} from 'discord-api-types/v10';

export namespace BitField {
  export type Resolvable<B extends number | bigint> = B | BitField<B> | readonly Resolvable<B>[];
}

// B is the enum its flags come from, or bigint for permissions as they are not one
export class BitField<B extends number | bigint> {
  readonly #value: bigint;

  constructor(bits: BitField.Resolvable<B> = []) {
    this.#value = BitField.resolve(bits);
  }

  valueOf() {
    return this.#value;
  }

  // As Discord takes permissions, which are too big for a number
  toJSON() {
    return this.#value.toString();
  }

  has(...bits: BitField.Resolvable<B>[]) {
    const wanted = BitField.resolve(bits);
    return (this.#value & wanted) === wanted;
  }

  add(...bits: BitField.Resolvable<B>[]): this {
    return this.#with(this.#value | BitField.resolve(bits));
  }
  remove(...bits: BitField.Resolvable<B>[]): this {
    return this.#with(this.#value & ~BitField.resolve(bits));
  }

  #with(value: bigint) {
    return new (this.constructor as new (bits: bigint) => this)(value);
  }

  static resolve(bits: unknown): bigint {
    if (typeof bits === 'bigint') return bits;
    if (typeof bits === 'number') return BigInt(bits);
    if (bits instanceof BitField) return bits.valueOf();
    if (Array.isArray(bits)) {
      return bits.reduce<bigint>((all, bit) => all | BitField.resolve(bit), 0n);
    }

    throw new TypeError(`Invalid bit field value: ${String(bits)}`);
  }
}

export class GuildMemberFlagsBitField extends BitField<GuildMemberFlags> {}

export class MessageFlagsBitField extends BitField<MessageFlags> {}

export class PermissionsBitField extends BitField<bigint> {
  // Administrators can do everything
  override has(...bits: BitField.Resolvable<bigint>[]) {
    return super.has(PermissionFlagsBits.Administrator) || super.has(...bits);
  }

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

export class RoleFlagsBitField extends BitField<RoleFlags> {}

export class SkuFlagsBitField extends BitField<SKUFlags> {}

export class UserFlagsBitField extends BitField<UserFlags> {}
