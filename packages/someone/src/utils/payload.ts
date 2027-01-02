import { DataURI } from './data-uri.js';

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

  /** Contents of an image or sound file. */
  export type Bytes = Uint8Array | ArrayBuffer;

  /**
   * Outgoing payload with camelCase keys. Nested values can be builders. `FileKey` names the
   * top-level keys that take a file, as its contents or a data URI.
   */
  export type Body<Value, FileKey extends string = never> = Value extends readonly (infer Item)[]
    ? readonly Write<Item>[]
    : Value extends object
      ? {
          [Key in keyof Value as CamelKey<Key>]:
            | Write<Value[Key]>
            | (CamelKey<Key> extends FileKey ? Bytes : never);
        }
      : Value;

  /** A `Body` or a builder that produces one. */
  export type Write<Value, FileKey extends string = never> =
    | Body<Value, FileKey>
    | { toJSON(): Extract<Value, object> };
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
   * Returns a copy with Discord's key names. Converts builders to JSON, bigints to strings and file
   * contents to data URIs. Hyphenated keys such as `en-GB` stay unchanged.
   *
   * @throws If a file's type is not one that Discord accepts.
   */
  static write<Value>(value: Payload.Write<Value> | Payload.Write<Value, string>): Value;
  static write(value: unknown): unknown {
    if (typeof value === 'bigint') return value.toString();
    if (Array.isArray(value)) return value.map((item) => this.write(item));
    if (typeof value !== 'object' || value === null) return value;
    // Check before toJSON, which a Node.js Buffer also has
    if (value instanceof Uint8Array || value instanceof ArrayBuffer) return DataURI.from(value);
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
