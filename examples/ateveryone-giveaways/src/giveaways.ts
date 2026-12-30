import { DatabaseSync } from 'node:sqlite';

export interface Giveaway {
  /** Also the id of its message. */
  id: string;
  channelId: string;
  hostId: string;
  prize: string;
  winnerCount: number;
  endsAt: number;
  entrantCount: number;
  /** Undefined until it has ended. */
  winners: string[] | undefined;
}

// Comes with Node, and is one file, so a restart forgets nothing
const database = new DatabaseSync(new URL('../giveaways.db', import.meta.url));
database.exec(`
  CREATE TABLE IF NOT EXISTS giveaways (
    id TEXT PRIMARY KEY,
    channelId TEXT NOT NULL,
    hostId TEXT NOT NULL,
    prize TEXT NOT NULL,
    winnerCount INTEGER NOT NULL,
    endsAt INTEGER NOT NULL,
    winners TEXT
  );
  CREATE TABLE IF NOT EXISTS entrants (
    giveawayId TEXT NOT NULL,
    userId TEXT NOT NULL,
    PRIMARY KEY (giveawayId, userId)
  );
`);

export function addGiveaway(giveaway: Omit<Giveaway, 'entrantCount' | 'winners'>) {
  const { id, channelId, hostId, prize, winnerCount, endsAt } = giveaway;
  database
    .prepare('INSERT INTO giveaways VALUES (?, ?, ?, ?, ?, ?, NULL)')
    .run(id, channelId, hostId, prize, winnerCount, endsAt);
}

export function getGiveaway(id: string): Giveaway | undefined {
  const row = database
    .prepare(
      `SELECT *, (SELECT count(*) FROM entrants WHERE giveawayId = id) AS entrantCount
       FROM giveaways WHERE id = ?`,
    )
    .get(id) as (Omit<Giveaway, 'winners'> & { winners: string | null }) | undefined;
  return row && { ...row, winners: row.winners ? JSON.parse(row.winners) : undefined };
}

/** Those still open that end before a time, or should have already. */
export function getEndingBefore(time: number) {
  return database
    .prepare('SELECT id, endsAt FROM giveaways WHERE winners IS NULL AND endsAt < ?')
    .all(time) as Pick<Giveaway, 'id' | 'endsAt'>[];
}

/** Enter someone, or take them out if they had. Says whether they are in now. */
export function toggleEntrant(id: string, userId: string) {
  const { changes } = database
    .prepare('DELETE FROM entrants WHERE giveawayId = ? AND userId = ?')
    .run(id, userId);
  if (changes) return false;

  database.prepare('INSERT INTO entrants VALUES (?, ?)').run(id, userId);
  return true;
}

/** Pick winners at random, other than those there are, and end it if it was open. */
export function pickWinners({ id, winnerCount, winners = [] }: Giveaway) {
  const rows = database
    .prepare(
      `SELECT userId FROM entrants
       WHERE giveawayId = ? AND userId NOT IN (SELECT value FROM json_each(?))
       ORDER BY random() LIMIT ?`,
    )
    .all(id, JSON.stringify(winners), winnerCount) as { userId: string }[];

  const picked = rows.map(({ userId }) => userId);
  database
    .prepare('UPDATE giveaways SET winners = ?, endsAt = min(endsAt, ?) WHERE id = ?')
    .run(JSON.stringify(picked), Date.now(), id);
  return picked;
}
