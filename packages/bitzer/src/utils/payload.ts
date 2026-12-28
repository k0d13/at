export namespace Payload {
  type CamelKey<K> = K extends `${infer A}_${infer B}` ? `${A}${Capitalize<CamelKey<B>>}` : K;

  // Something of Discord's, with its names in camel case
  export type Read<T> = T extends readonly (infer U)[]
    ? Read<U>[]
    : T extends object
      ? { [K in keyof T as CamelKey<K>]: Read<T[K]> }
      : T;

  // The same for sending, where anything inside can also be a builder
  export type Body<T> = T extends readonly (infer U)[]
    ? readonly Write<U>[]
    : T extends object
      ? { [K in keyof T as CamelKey<K>]: Write<T[K]> }
      : T;
  export type Write<T> = Body<T> | { toJSON(): Extract<T, object> };
}

export class Payload extends null {
  static read<T>(value: T): Payload.Read<T>;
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

  static write<T>(value: Payload.Write<T>): T;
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
