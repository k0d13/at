import type { Schedule } from './schedule.js';

export namespace SqlStore {
  /**
   * Executes a tagged SQL query and returns its rows. Each value binds between two adjacent SQL
   * fragments.
   */
  export type Query = (sql: TemplateStringsArray, ...values: any[]) => unknown;
}

/**
 * Stores scheduled runs in SQLite or PostgreSQL. Creates the `at_store` table on first use.
 *
 * Accepts a tagged SQL function. For drivers with positional placeholders, join the SQL fragments
 * with the driver's placeholder and bind the values separately.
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
    // Some SQL drivers return large timestamps as strings
    return row?.due == null ? undefined : Number(row.due);
  }

  async #run(sql: TemplateStringsArray, ...values: (string | number | null)[]) {
    const query = this.#query;
    // An async wrapper turns synchronous driver errors into rejected promises
    const run = async () => [...((await query(sql, ...values)) as Iterable<Record<string, any>>)];
    try {
      return await run();
    } catch {
      // The table may be missing on first use. The retry surfaces other errors
      await query`CREATE TABLE IF NOT EXISTS at_store (key TEXT PRIMARY KEY, value TEXT NOT NULL, due BIGINT)`;
      return run();
    }
  }
}
