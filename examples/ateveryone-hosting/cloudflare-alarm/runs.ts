import { type Schedule, SqlStore } from '@ateveryone/schedule';
import { DurableObject } from 'cloudflare:workers';
import { app } from './app.ts';

/** Keeps when each task is due, with an alarm for the first of them. */
export class Runs extends DurableObject implements Schedule.Store {
  readonly #store = new SqlStore((sql, ...values) =>
    this.ctx.storage.sql.exec(sql.join('?'), ...values).toArray(),
  );

  async get(key: string) {
    return this.#store.get(key);
  }

  async put(key: string, value: unknown, due?: number, from?: number) {
    await this.#store.put(key, value, due, from);
    await this.#setAlarm();
  }

  async delete(key: string, due?: number) {
    await this.#store.delete(key, due);
    await this.#setAlarm();
  }

  async take(now: number, until: number) {
    const entries = await this.#store.take(now, until);
    await this.#setAlarm();
    return entries;
  }

  async next() {
    return this.#store.next();
  }

  override async alarm() {
    await app.tick();
  }

  async #setAlarm() {
    const next = await this.#store.next();
    if (next === undefined) await this.ctx.storage.deleteAlarm();
    else await this.ctx.storage.setAlarm(next);
  }
}
