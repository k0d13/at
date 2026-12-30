-- Coins are kept the same way as items. A change that would leave less than none is refused
CREATE TABLE IF NOT EXISTS bags (
  user_id TEXT NOT NULL,
  item TEXT NOT NULL,
  count INTEGER NOT NULL CHECK (count >= 0),
  PRIMARY KEY (user_id, item)
);

CREATE TABLE IF NOT EXISTS cooldowns (
  key TEXT PRIMARY KEY,
  ends_at INTEGER NOT NULL
);
