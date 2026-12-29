export namespace Payload {
  type CamelKey<Key> = Key extends `${infer First}_${infer Rest}`
    ? `${First}${Capitalize<CamelKey<Rest>>}`
    : Key;

  /** Something of Discord's, with its names in camel case. */
  export type Read<Value> = Value extends readonly (infer Item)[]
    ? Read<Item>[]
    : Value extends object
      ? { [Key in keyof Value as CamelKey<Key>]: Read<Value[Key]> }
      : Value;

  /** The same for sending, where anything inside can also be a builder. */
  export type Body<Value> = Value extends readonly (infer Item)[]
    ? readonly Write<Item>[]
    : Value extends object
      ? { [Key in keyof Value as CamelKey<Key>]: Write<Value[Key]> }
      : Value;

  /** A `Body`, or a builder of it. */
  export type Write<Value> = Body<Value> | { toJSON(): Extract<Value, object> };
}

/** Converts between Discord's names and camel case. */
export class Payload extends null {
  /** Copy something from Discord with its names in camel case. */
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
   * Copy something to send, with Discord's names.
   *
   * Builders are turned to JSON and bigints to strings. Keys with a hyphen, such as `en-GB`, are
   * kept.
   */
  static write<Value>(value: Payload.Write<Value>): Value;
  static write(value: unknown): unknown {
    if (typeof value === 'bigint') return value.toString();
    if (Array.isArray(value)) return value.map((item) => this.write(item));
    if (typeof value !== 'object' || value === null) return value;
    if ('toJSON' in value && typeof value.toJSON === 'function') return this.write(value.toJSON());

    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        // Not locales, such as en-GB
        key.includes('-') ? key : key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`),
        this.write(item),
      ]),
    );
  }
}
