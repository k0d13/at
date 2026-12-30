import { Collection, type ReadonlyCollection } from '@discordjs/collection';
import type { Client } from '#/client/client.js';
import type { Base } from '#/structures/base.js';

export namespace BaseManager {
  /** How to get one by its id. */
  export interface FetchOptions {
    /** Ask Discord even if it is cached, which also brings the cache up to date */
    force?: boolean;
  }
}

/** Gets one kind of structure, and keeps those the cache has room for. */
export abstract class BaseManager<
  Complete extends Incomplete & Base<Data>,
  Incomplete extends Base<any>,
  Data extends object = Complete['~data'],
> {
  readonly client: Client;
  readonly #cache = new Collection<string, Complete>();
  // Ids by when Discord last sent them, if there is a limit to go past. Apart from the cache, so its order never changes mid-loop
  readonly #recent = new Set<string>();
  readonly #limit: number;

  constructor(client: Client, limit = 0) {
    this.client = client;
    this.#limit = limit;
  }

  /**
   * Empty unless the client's `cache` option gives a limit.
   *
   * Past the limit, the one Discord sent longest ago is dropped.
   */
  get cache(): ReadonlyCollection<string, Complete> {
    return this.#cache;
  }

  abstract '~idOf'(data: Data): string;
  abstract '~create'(data: Data): Complete;

  '~add'(data: Data): Complete {
    const id = this['~idOf'](data);
    const structure = this.#cache.get(id)?.['~patch'](data) ?? this['~create'](data);
    if (this.#limit <= 0) return structure;

    this.#cache.set(id, structure);
    if (this.#limit === Infinity) return structure;

    this.#recent.delete(id);
    this.#recent.add(id);
    if (this.#recent.size > this.#limit) {
      const [oldest] = this.#recent;
      this['~remove'](oldest!);
    }

    return structure;
  }

  // How it is now, and how it was if that is cached
  '~update'(data: Data): [now: Complete, old?: Complete] {
    const old = this.#cache.get(this['~idOf'](data))?.['~copy']();
    return [this['~add'](data), old];
  }

  // For what the client itself changed. The cache waits for the event, or that would have no old one
  '~make'(data: Data): Complete {
    const cached = this.#cache.get(this['~idOf'](data));
    return cached?.['~copy']()['~patch'](data) ?? this['~create'](data);
  }

  '~remove'(id: string) {
    const structure = this.#cache.get(id);
    this.#cache.delete(id);
    this.#recent.delete(id);
    return structure;
  }

  '~replace'(data: readonly Data[]) {
    const ids = new Set(data.map((item) => this['~idOf'](item)));
    for (const id of this.#cache.keys()) if (!ids.has(id)) this['~remove'](id);
    for (const item of data) this['~add'](item);
  }
}
