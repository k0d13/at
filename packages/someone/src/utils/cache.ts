import { Collection, type ReadonlyCollection } from '@discordjs/collection';
import type { Base } from '#/structures/base.js';

export namespace Cache {
  export interface Options<Structure, Data> {
    // Nothing is kept without a limit
    limit: number | undefined;
    idOf: (data: Data) => string;
    create: (data: Data) => Structure;
    // Parent ID, for caches shared by every guild or channel
    groupOf?: (structure: Structure) => string | undefined;
    // Whether new data can patch the cached structure instead of replacing it
    canPatch?: (structure: Structure, data: Data) => boolean;
    // Runs before an entry is removed or evicted, and when the entry was never cached
    onRemove?: (id: string) => void;
  }
}

// Storage behind managers. At capacity, evicts the entry least recently received from Discord
export class Cache<Structure extends Base<Data>, Data extends object = Structure['~data']> {
  readonly #options: Cache.Options<Structure, Data>;
  // Created on first use because most caches stay empty
  #entries?: Collection<string, Structure>;
  // Track recency separately so refreshing an entry cannot reorder the cache during iteration
  #recent?: Set<string>;
  // Index entries by parent to avoid scanning the entire cache for one guild or channel
  #groups?: Map<string, Collection<string, Structure>>;

  constructor(options: Cache.Options<Structure, Data>) {
    this.#options = options;
  }

  get entries(): ReadonlyCollection<string, Structure> {
    this.#entries ??= new Collection();
    return this.#entries;
  }

  add(data: Data): Structure {
    const { limit = 0, idOf, create } = this.#options;
    const id = idOf(data);
    const known = this.#patchable(data);
    if (!known && this.#entries?.has(id)) this.remove(id);

    const structure = known?.['~patch'](data) ?? create(data);
    if (limit <= 0) return structure;

    this.#entries ??= new Collection();
    this.#entries.set(id, structure);
    this.#index(id, structure);
    if (limit === Infinity) return structure;

    this.#recent ??= new Set();
    this.#recent.delete(id);
    this.#recent.add(id);
    if (this.#recent.size > limit) {
      const [oldest] = this.#recent;
      this.remove(oldest!);
    }

    return structure;
  }

  // Snapshot the cached value before applying the update
  update(data: Data): [now: Structure, old?: Structure] {
    const old = this.#entries?.get(this.#options.idOf(data))?.['~copy']();
    return [this.add(data), old];
  }

  // Return client edits separately so the next gateway event still has the previous cached value
  make(data: Data): Structure {
    return this.#patchable(data)?.['~copy']()['~patch'](data) ?? this.#options.create(data);
  }

  remove(id: string) {
    this.#options.onRemove?.(id);
    const structure = this.#entries?.get(id);
    if (!structure) return undefined;

    this.#entries?.delete(id);
    this.#recent?.delete(id);

    const group = this.#options.groupOf?.(structure);
    if (group === undefined) return structure;

    const entries = this.#groups?.get(group);
    entries?.delete(id);
    if (!entries?.size) this.#groups?.delete(group);
    return structure;
  }

  replace(data: readonly Data[]) {
    const ids = new Set(data.map((item) => this.#options.idOf(item)));
    for (const id of this.entries.keys()) if (!ids.has(id)) this.remove(id);
    for (const item of data) this.add(item);
  }

  groupIds(): Iterable<string> {
    return this.#groups?.keys() ?? [];
  }

  // Entries can be removed while iterating over the result
  in(group: string): ReadonlyCollection<string, Structure> {
    return this.#groups?.get(group) ?? new Collection();
  }

  removeIn(group: string) {
    for (const id of this.in(group).keys()) this.remove(id);
  }

  #patchable(data: Data) {
    const { idOf, canPatch } = this.#options;
    const known = this.#entries?.get(idOf(data));
    return known && (canPatch?.(known, data) ?? true) ? known : undefined;
  }

  #index(id: string, structure: Structure) {
    const group = this.#options.groupOf?.(structure);
    if (group === undefined) return;

    this.#groups ??= new Map();
    const entries = this.#groups.get(group) ?? new Collection();
    this.#groups.set(group, entries.set(id, structure));
  }
}
