import { InvalidBitFieldError } from '#/errors/invalid-bit-field-error.js';
export namespace BitField {
  /** A flag, a bit field or a list of either. */
  export type Resolvable<Flag extends number | bigint> =
    | Flag
    | BitField<Flag>
    | readonly Resolvable<Flag>[];
}

/** An immutable set of flags. `Flag` is the flag enum or `bigint` for permissions. */
export class BitField<Flag extends number | bigint> {
  readonly #value: bigint;

  constructor(bits: BitField.Resolvable<Flag> = []) {
    this.#value = BitField.resolve(bits);
  }

  valueOf() {
    return this.#value;
  }

  // Serialise permissions as decimal strings to avoid losing precision
  toJSON() {
    return this.#value.toString();
  }

  /** Checks whether all specified flags are set. */
  has(...bits: BitField.Resolvable<Flag>[]) {
    const wanted = BitField.resolve(bits);
    return (this.#value & wanted) === wanted;
  }

  /** Returns a copy with the specified flags set. */
  add(...bits: BitField.Resolvable<Flag>[]): this {
    return this.#with(this.#value | BitField.resolve(bits));
  }

  /** Returns a copy with the specified flags cleared. */
  remove(...bits: BitField.Resolvable<Flag>[]): this {
    return this.#with(this.#value & ~BitField.resolve(bits));
  }

  #with(value: bigint) {
    return new (this.constructor as new (bits: bigint) => this)(value);
  }

  /**
   * Combines flags and bit fields into a single `bigint`.
   *
   * @throws If a value is not a number, bigint, bit field or list of these.
   */
  static resolve(bits: unknown): bigint {
    if (typeof bits === 'bigint') return bits;
    if (typeof bits === 'number') return BigInt(bits);
    if (bits instanceof BitField) return bits.valueOf();
    if (Array.isArray(bits)) {
      return bits.reduce<bigint>((all, bit) => all | BitField.resolve(bit), 0n);
    }

    throw new InvalidBitFieldError({ value: bits });
  }
}
