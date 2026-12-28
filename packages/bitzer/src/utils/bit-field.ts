import { type UserFlags } from 'discord-api-types/v10';

export namespace BitField {
  export type Resolvable<B extends number | bigint> = B | BitField<B> | readonly Resolvable<B>[];
}

// B is the enum its flags come from
export class BitField<B extends number | bigint> {
  readonly #value: bigint;

  constructor(bits: BitField.Resolvable<B> = []) {
    this.#value = BitField.resolve(bits);
  }

  valueOf() {
    return this.#value;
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

export class UserFlagsBitField extends BitField<UserFlags> {}
