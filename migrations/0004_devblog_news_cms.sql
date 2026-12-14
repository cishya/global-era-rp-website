-- 0004_devblog_news_cms.sql
-- Non-destructive schema addition for supported Dev Blog & News item overrides.
-- Zero demonstration records inserted; existing Dev Blog news items remain unchanged until staff save an edit.

CREATE TABLE IF NOT EXISTS devblog_overrides (
  id TEXT PRIMARY KEY,
  tag TEXT,
  title TEXT,
  caption TEXT,
  is_enabled INTEGER NOT NULL DEFAULT 0 CHECK (is_enabled IN (0, 1)),
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
