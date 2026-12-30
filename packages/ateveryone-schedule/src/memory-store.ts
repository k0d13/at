import type { Schedule } from './schedule.js';

/** Forgets everything when the process stops, for a schedule that was given no other store. */
export class MemoryStore implements Schedule.Store {
  readonly #entries = new Map<string, { value: unknown; due: number | undefined }>();

  get(key: string) {
    return this.#entries.get(key)?.value;
  }

  put(key: string, value: unknown, due?: number, from?: number) {
    if (from !== undefined && this.#entries.get(key)?.due !== from) return;
    this.#entries.set(key, { value, due });
  }

  delete(key: string, due?: number) {
    if (due === undefined || this.#entries.get(key)?.due === due) this.#entries.delete(key);
  }

  take(now: number, until: number) {
    const taken: Schedule.Entry[] = [];
    for (const [key, entry] of this.#entries) {
      if (entry.due === undefined || entry.due > now) continue;
      entry.due = until;
      taken.push({ key, value: entry.value });
    }
    return taken;
  }

  next() {
    const times = [...this.#entries.values()].flatMap(({ due }) => due ?? []);
    return times.length ? Math.min(...times) : undefined;
  }
}
