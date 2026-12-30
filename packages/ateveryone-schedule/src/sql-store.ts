import type { Schedule } from './schedule.js';

export namespace SqlStore {
  /** Runs a query, and gives its rows. The values go where the gaps between `sql` are. */
  export type Query = (sql: TemplateStringsArray, ...values: any[]) => unknown;
}

/**
 * Keeps things in a SQLite or Postgres database, in a table named `at_store` that it makes itself.
 *
 * It takes a tag for SQL, as many Postgres packages have. For others, join the parts with whatever
 * the database has for a value.
 *
 * @example
 * ```ts
 * // With postgres, Neon and such
 * const store = new SqlStore(postgres(process.env.DATABASE_URL));
 *
 * // With the SQLite in Node
 * const database = new DatabaseSync('bot.db');
 * const store = new SqlStore((sql, ...values) => database.prepare(sql.join('?')).all(...values));
 * ```
 */
export class SqlStore implements Schedule.Store {
  readonly #query: SqlStore.Query;

  constructor(query: SqlStore.Query) {
    this.#query = query;
  }

  async get(key: string) {
    const [row] = await this.#run`SELECT value FROM at_store WHERE key = ${key}`;
    return row && JSON.parse(row.value);
  }

  async put(key: string, value: unknown, due?: number, from?: number) {
    const json = JSON.stringify(value);
    if (from !== undefined) {
      await this.#run`
        UPDATE at_store SET value = ${json}, due = ${due ?? null} WHERE key = ${key} AND due = ${from}`;
      return;
    }

    await this.#run`
      INSERT INTO at_store (key, value, due) VALUES (${key}, ${json}, ${due ?? null})
      ON CONFLICT (key) DO UPDATE SET value = excluded.value, due = excluded.due`;
  }

  async delete(key: string, due?: number) {
    if (due === undefined) await this.#run`DELETE FROM at_store WHERE key = ${key}`;
    else await this.#run`DELETE FROM at_store WHERE key = ${key} AND due = ${due}`;
  }

  async take(now: number, until: number) {
    const rows =
      await this.#run`UPDATE at_store SET due = ${until} WHERE due <= ${now} RETURNING key, value`;
    return rows.map(({ key, value }) => ({ key, value: JSON.parse(value) as unknown }));
  }

  async next() {
    const [row] = await this.#run`SELECT min(due) AS due FROM at_store`;
    // Some give a number this big as a string
    return row?.due == null ? undefined : Number(row.due);
  }

  async #run(sql: TemplateStringsArray, ...values: (string | number | null)[]) {
    const query = this.#query;
    // Async, as some throw before they give a promise
    const run = async () => [...((await query(sql, ...values)) as Iterable<Record<string, any>>)];
    try {
      return await run();
    } catch {
      // Most likely there is no table yet. If it was anything else, trying again says what
      await query`CREATE TABLE IF NOT EXISTS at_store (key TEXT PRIMARY KEY, value TEXT NOT NULL, due BIGINT)`;
      return run();
    }
  }
}
