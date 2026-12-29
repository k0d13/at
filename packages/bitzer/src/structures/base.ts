import type { Client } from '#/client/client.js';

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

  complete(): boolean {
    return true;
  }
  partial() {
    return !this.complete();
  }

  static '~resolveId'(resolvable: string | Base<any>) {
    return typeof resolvable === 'string' ? resolvable : resolvable.id;
  }
}
