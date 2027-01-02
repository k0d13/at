import type { Client } from '#/client/client.js';

/** A Discord resource bound to the client that received it. */
export abstract class Base<Data extends object> {
  readonly client: Client;
  readonly ' data': Data;

  constructor(client: Client, data: Data) {
    this.client = client;
    // Copy the payload so patches cannot mutate the caller's data
    this[' data'] = { ...data };
  }
  ' patch'(data: Partial<Data>) {
    Object.assign(this[' data'], data);
    return this;
  }
  // Give the copy its own data so patches cannot affect the original
  ' copy'(): this {
    const copy = Object.create(Object.getPrototypeOf(this));
    return Object.assign(copy, this, { ' data': { ...this[' data'] } });
  }

  // Managers are made on first use, then kept so that repeated reads give the same one. The property
  // is not enumerable, so ' copy' leaves it behind and the copy makes its own
  ' keep'<Manager>(name: string, manager: Manager): Manager {
    Object.defineProperty(this, name, { value: manager });
    return manager;
  }

  abstract get id(): string;
  valueOf() {
    return this.id;
  }
  toString() {
    return this.id;
  }

  /** Whether this object contains the complete resource. */
  complete(): boolean {
    return true;
  }

  /** Whether this object contains only partial data. */
  partial() {
    return !this.complete();
  }

  static ' resolveId'(resolvable: string | Base<any>) {
    return typeof resolvable === 'string' ? resolvable : resolvable.id;
  }

  // Data already known about a resource, for fields that Discord omits after an edit
  static ' resolveData'<Data extends object>(resolvable: string | Base<Data>): Partial<Data> {
    return typeof resolvable === 'string' ? {} : resolvable[' data'];
  }
}
