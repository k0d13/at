import { env } from 'cloudflare:workers';

const { STORE: store } = env as { STORE: D1Database };

const startingCoins = 50;

/** How many of each item someone has, and their coins. */
export async function getBag(userId: string) {
  const { results } = await store
    .prepare('SELECT item, count FROM bags WHERE user_id = ?')
    .bind(userId)
    .all<{ item: string; count: number }>();

  const { coins = startingCoins, ...items } = Object.fromEntries(
    results.map(({ item, count }) => [item, count]),
  );
  return { coins, items };
}

export interface Change {
  userId: string;
  /** The name of an item, or `coins` */
  item: string;
  /** How many to add, or to take if negative */
  by: number;
}

/** Make every change, or none and give false if someone does not have enough. */
export async function changeBags(...changes: Change[]) {
  const add = store.prepare('INSERT OR IGNORE INTO bags (user_id, item, count) VALUES (?, ?, ?)');
  const change = store.prepare('UPDATE bags SET count = count + ? WHERE user_id = ? AND item = ?');

  try {
    // A batch is one transaction, so nobody pays and gets nothing
    await store.batch(
      changes.flatMap(({ userId, item, by }) => [
        add.bind(userId, item, item === 'coins' ? startingCoins : 0),
        change.bind(by, userId, item),
      ]),
    );
    return true;
  } catch (error) {
    // From the CHECK in schema.sql
    if (String(error).includes('CHECK constraint failed')) return false;
    throw error;
  }
}

/** Start a cooldown, or give when it ends if there already is one. */
export async function startCooldown(key: string, seconds: number) {
  const now = Date.now();
  // In one step, so that using it twice at once only works once
  const { meta } = await store
    .prepare(
      `INSERT INTO cooldowns (key, ends_at) VALUES (?1, ?2)
      ON CONFLICT (key) DO UPDATE SET ends_at = ?2 WHERE ends_at <= ?3`,
    )
    .bind(key, now + seconds * 1000, now)
    .run();
  if (meta.changes) return undefined;

  return store
    .prepare('SELECT ends_at FROM cooldowns WHERE key = ?')
    .bind(key)
    .first<number>('ends_at');
}
