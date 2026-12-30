export namespace Payload {
  type CamelKey<Key> = Key extends `${infer First}_${infer Rest}`
    ? `${First}${Capitalize<CamelKey<Rest>>}`
    : Key;

  /** Discord payload with camelCase keys at every level. */
  export type Read<Value> = Value extends readonly (infer Item)[]
    ? Read<Item>[]
    : Value extends object
      ? { [Key in keyof Value as CamelKey<Key>]: Read<Value[Key]> }
      : Value;

  /** Outgoing payload with camelCase keys. Nested values can be builders. */
  export type Body<Value> = Value extends readonly (infer Item)[]
    ? readonly Write<Item>[]
    : Value extends object
      ? { [Key in keyof Value as CamelKey<Key>]: Write<Value[Key]> }
      : Value;

  /** A `Body` or a builder that produces one. */
  export type Write<Value> = Body<Value> | { toJSON(): Extract<Value, object> };
}

/** Converts payload keys between Discord's naming conventions and camelCase. */
export class Payload extends null {
  /** Returns a copy of a Discord payload with camelCase keys. */
  static read<Value>(value: Value): Payload.Read<Value>;
  static read(value: unknown): unknown {
    if (Array.isArray(value)) return value.map((item) => this.read(item));
    if (typeof value !== 'object' || value === null) return value;

    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key.replace(/_([a-z\d])/g, (_, letter: string) => letter.toUpperCase()),
        this.read(item),
      ]),
    );
  }

  /**
   * Returns a copy with Discord's key names. Converts builders to JSON and bigints to strings.
   * Hyphenated keys such as `en-GB` stay unchanged.
   */
  static write<Value>(value: Payload.Write<Value>): Value;
  static write(value: unknown): unknown {
    if (typeof value === 'bigint') return value.toString();
    if (Array.isArray(value)) return value.map((item) => this.write(item));
    if (typeof value !== 'object' || value === null) return value;
    if ('toJSON' in value && typeof value.toJSON === 'function') return this.write(value.toJSON());

    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        // Preserve hyphenated keys such as the locale en-GB
        key.includes('-') ? key : key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`),
        this.write(item),
      ]),
    );
  }
}
