import { Collection, type ReadonlyCollection } from '@discordjs/collection';
import type { Client } from '#/client/client.js';
import type { Resource } from '#/resources/resource.js';

export abstract class Manager<
  R extends P & Resource<D>,
  P extends Resource<any>,
  D extends object = R['~data'],
> {
  readonly client: Client;
  readonly #cache = new Collection<string, R>();
  // Ids by when Discord last sent them. Apart from the cache, so its order never changes mid-loop
  readonly #recent = new Set<string>();
  readonly #limit: number;

  constructor(client: Client, limit = 0) {
    this.client = client;
    this.#limit = limit;
  }

  get cache(): ReadonlyCollection<string, R> {
    return this.#cache;
  }

  resolve(resolvable: string | P) {
    if (typeof resolvable === 'string') return this.cache.get(resolvable);
    if (resolvable.complete()) return resolvable as P & R;
    return this.cache.get(resolvable.id);
  }

  resolveId(resolvable: string | P) {
    return typeof resolvable === 'string' ? resolvable : resolvable.id;
  }

  protected abstract '~idOf'(data: D): string;
  protected abstract '~create'(data: D): R;

  '~add'(data: D): R {
    const id = this['~idOf'](data);
    const resource = this.#cache.get(id)?.['~patch'](data) ?? this['~create'](data);
    if (this.#limit <= 0) return resource;

    this.#cache.set(id, resource);
    this.#recent.delete(id);
    this.#recent.add(id);
    if (this.#recent.size > this.#limit) {
      const [oldest] = this.#recent;
      this['~remove'](oldest!);
    }

    return resource;
  }

  '~remove'(id: string) {
    const resource = this.#cache.get(id);
    this.#cache.delete(id);
    this.#recent.delete(id);
    return resource;
  }

  '~replace'(data: readonly D[]) {
    const ids = new Set(data.map((item) => this['~idOf'](item)));
    for (const id of this.#cache.keys()) if (!ids.has(id)) this['~remove'](id);
    for (const item of data) this['~add'](item);
  }
}
