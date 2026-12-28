import type { Cooldowns } from './cooldowns.js';

// Only for a bot that is one process. Serverless hosts do not share memory between requests
export class MemoryStore implements Cooldowns.Store {
  readonly #ends = new Map<string, number>();
  #starts = 0;

  async start(key: string, seconds: number) {
    if (++this.#starts % 1000 === 0) this.#sweep();

    const end = this.#ends.get(key) ?? 0;
    if (end > Date.now()) return new Date(end);

    this.#ends.set(key, Date.now() + seconds * 1000);
    return undefined;
  }

  #sweep() {
    for (const [key, end] of this.#ends) if (end <= Date.now()) this.#ends.delete(key);
  }
}
