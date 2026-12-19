-- One account per sync key. Only the key's SHA-256 is stored, so the database cannot hand a key back.
CREATE TABLE accounts (
  id INTEGER PRIMARY KEY,
  key_hash TEXT NOT NULL UNIQUE,
  -- Each sync takes the next value and stamps the rows it writes; a device pulls the rows above the last one it saw.
  seq INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  synced_at INTEGER
);

-- The latest status a learner chose per word and grammar feature. New (0) stays as a row so a reset reaches other
-- devices; `at` is when it was chosen, capped at the time the server received it.
CREATE TABLE vocab (
  account_id INTEGER NOT NULL,
  lang TEXT NOT NULL,
  lemma TEXT NOT NULL,
  homograph TEXT NOT NULL,
  status INTEGER NOT NULL,
  at INTEGER NOT NULL,
  seq INTEGER NOT NULL,
  PRIMARY KEY (account_id, lang, lemma, homograph)
) WITHOUT ROWID;
CREATE INDEX vocab_account_seq ON vocab (account_id, seq);

CREATE TABLE grammar (
  account_id INTEGER NOT NULL,
  lang TEXT NOT NULL,
  feat TEXT NOT NULL,
  status INTEGER NOT NULL,
  at INTEGER NOT NULL,
  seq INTEGER NOT NULL,
  PRIMARY KEY (account_id, lang, feat)
) WITHOUT ROWID;
CREATE INDEX grammar_account_seq ON grammar (account_id, seq);
