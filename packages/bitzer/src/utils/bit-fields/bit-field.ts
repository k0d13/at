export namespace BitField {
  export type Resolvable<Flag extends number | bigint> =
    | Flag
    | BitField<Flag>
    | readonly Resolvable<Flag>[];
}

// B is the enum its flags come from, or bigint for permissions as they are not one
export class BitField<Flag extends number | bigint> {
  readonly #value: bigint;

  constructor(bits: BitField.Resolvable<Flag> = []) {
    this.#value = BitField.resolve(bits);
  }

  valueOf() {
    return this.#value;
  }

  // As Discord takes permissions, which are too big for a number
  toJSON() {
    return this.#value.toString();
  }

  has(...bits: BitField.Resolvable<Flag>[]) {
    const wanted = BitField.resolve(bits);
    return (this.#value & wanted) === wanted;
  }

  add(...bits: BitField.Resolvable<Flag>[]): this {
    return this.#with(this.#value | BitField.resolve(bits));
  }
  remove(...bits: BitField.Resolvable<Flag>[]): this {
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
