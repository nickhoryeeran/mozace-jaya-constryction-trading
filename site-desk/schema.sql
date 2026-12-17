-- Site daily desk: D1 schema
-- People sign in with a personal link (token). Records hold everything else as JSON.

CREATE TABLE IF NOT EXISTS people (
  id      TEXT PRIMARY KEY,
  name    TEXT NOT NULL,
  role    TEXT NOT NULL CHECK (role IN ('sup','boss','crew')),
  crew    TEXT,
  token   TEXT NOT NULL UNIQUE,
  created INTEGER NOT NULL
);

-- kind: setup, task, defect, delay, order, drawing, photo, day, men
CREATE TABLE IF NOT EXISTS rec (
  id      TEXT PRIMARY KEY,
  kind    TEXT NOT NULL,
  data    TEXT NOT NULL,
  by      TEXT,
  updated INTEGER NOT NULL,
  del     INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS rec_updated ON rec(updated);
