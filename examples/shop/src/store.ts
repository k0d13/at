import { env } from 'cloudflare:workers';

const { STORE: store } = env as { STORE: D1Database };

const startingCoins = 50;

/** A user's coin balance and item counts. */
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
  /** Bakery item name or `coins`. */
  item: string;
  /** Quantity to add. Negative values remove items. */
  by: number;
}

/** Applies all changes together. Returns false if any balance would fall below zero. */
export async function changeBags(...changes: Change[]) {
  const add = store.prepare('INSERT OR IGNORE INTO bags (user_id, item, count) VALUES (?, ?, ?)');
  const change = store.prepare('UPDATE bags SET count = count + ? WHERE user_id = ? AND item = ?');

  try {
    // Apply both changes in one transaction so payment and delivery succeed together
    await store.batch(
      changes.flatMap(({ userId, item, by }) => [
        add.bind(userId, item, item === 'coins' ? startingCoins : 0),
        change.bind(by, userId, item),
      ]),
    );
    return true;
  } catch (error) {
    // The schema rejects negative balances
    if (String(error).includes('CHECK constraint failed')) return false;
    throw error;
  }
}

/** Starts a cooldown or returns the expiry time of the active cooldown. */
export async function startCooldown(key: string, seconds: number) {
  const now = Date.now();
  // Claim the cooldown atomically so simultaneous requests cannot both succeed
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
