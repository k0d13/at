import type { Client } from '#/client/client.js';

/** Something Discord sends, wrapped with the client. */
export abstract class Base<Data extends object> {
  readonly client: Client;
  readonly '~data': Data;

  constructor(client: Client, data: Data) {
    this.client = client;
    // Copied, so patching does not write to an object the caller still holds
    this['~data'] = { ...data };
  }
  '~patch'(data: Partial<Data>) {
    Object.assign(this['~data'], data);
    return this;
  }
  // Apart from the original, so that patching one leaves the other as it was
  '~copy'(): this {
    const copy = Object.create(Object.getPrototypeOf(this));
    return Object.assign(copy, this, { '~data': { ...this['~data'] } });
  }

  abstract get id(): string;
  valueOf() {
    return this.id;
  }
  toString() {
    return this.id;
  }

  /** Whether this is the whole thing, rather than a partial. */
  complete(): boolean {
    return true;
  }

  /** Whether this has less on it than the whole thing. */
  partial() {
    return !this.complete();
  }

  static '~resolveId'(resolvable: string | Base<any>) {
    return typeof resolvable === 'string' ? resolvable : resolvable.id;
  }
}
