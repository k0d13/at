import { Collection, type ReadonlyCollection } from '@discordjs/collection';
import type { Client } from '#/client/client.js';
import type { Base } from '#/structures/base.js';

export namespace BaseManager {
  /** Options for fetching a resource by ID. */
  export interface FetchOptions {
    /** Bypasses the cache and refreshes the entry with data from Discord. */
    force?: boolean;
  }
}

/** Fetches resources of one type and maintains their optional cache. */
export abstract class BaseManager<
  Complete extends Base<Data>,
  Data extends object = Complete['~data'],
> {
  readonly client: Client;
  readonly #cache = new Collection<string, Complete>();
  // Track recency separately so refreshing an entry cannot reorder the cache during iteration
  readonly #recent = new Set<string>();
  readonly #limit: number;

  constructor(client: Client, limit = 0) {
    this.client = client;
    this.#limit = limit;
  }

  /**
   * Cached resources. Empty unless a cache limit is configured. At capacity, the cache evicts the
   * entry least recently received from Discord.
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

  // Snapshot the cached value before applying the update
  '~update'(data: Data): [now: Complete, old?: Complete] {
    const old = this.#cache.get(this['~idOf'](data))?.['~copy']();
    return [this['~add'](data), old];
  }

  // Return client edits separately so the next gateway event still has the previous cached value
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
