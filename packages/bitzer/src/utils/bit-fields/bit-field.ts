export namespace BitField {
  /** A flag, a bit field, or a list of either. */
  export type Resolvable<Flag extends number | bigint> =
    | Flag
    | BitField<Flag>
    | readonly Resolvable<Flag>[];
}

/**
 * An immutable set of flags.
 *
 * `Flag` is the enum they come from, or `bigint` for permissions, which are not one.
 */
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

  /** Check that every one of these is set. */
  has(...bits: BitField.Resolvable<Flag>[]) {
    const wanted = BitField.resolve(bits);
    return (this.#value & wanted) === wanted;
  }

  /** Make a copy with these set too. */
  add(...bits: BitField.Resolvable<Flag>[]): this {
    return this.#with(this.#value | BitField.resolve(bits));
  }

  /** Make a copy without these. */
  remove(...bits: BitField.Resolvable<Flag>[]): this {
    return this.#with(this.#value & ~BitField.resolve(bits));
  }

  #with(value: bigint) {
    return new (this.constructor as new (bits: bigint) => this)(value);
  }

  /**
   * Combine anything resolvable into one number.
   *
   * @throws If it is not a number, a bit field or a list of them
   */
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
