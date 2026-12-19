-- Passkeys replace sync keys, and one table of learner items replaces the vocab and grammar tables. No client ever
-- issued a sync key, so the old tables are dropped empty.
DROP TABLE vocab;
DROP TABLE grammar;
DROP TABLE accounts;

CREATE TABLE accounts (
  id INTEGER PRIMARY KEY,
  -- The WebAuthn user handle (base64url) and the name passkey managers list the account under.
  user_handle TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  -- Each sync that writes takes the next value and stamps the items it touches; a device pulls the items above the
  -- last one it saw.
  seq INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  -- The last sync of any device; an account still NULL here a month after creation is pruned.
  synced_at INTEGER
);
CREATE INDEX accounts_unsynced ON accounts (created_at) WHERE synced_at IS NULL;

CREATE TABLE passkeys (
  -- Credential ID, base64url.
  id TEXT PRIMARY KEY,
  account_id INTEGER NOT NULL,
  -- COSE public key, base64url.
  public_key TEXT NOT NULL,
  counter INTEGER NOT NULL,
  -- JSON array of authenticator transports, or NULL.
  transports TEXT,
  created_at INTEGER NOT NULL,
  used_at INTEGER
) WITHOUT ROWID;
CREATE INDEX passkeys_account ON passkeys (account_id);

-- A signed-in device holds a random bearer token; only its SHA-256 is stored.
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  account_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX sessions_account ON sessions (account_id);

-- Every passkey ceremony starts with a challenge, single-use and short-lived. Rows outlive their use for an hour so
-- that counting them by IP rate-limits ceremonies.
CREATE TABLE challenges (
  challenge TEXT PRIMARY KEY,
  -- 'register' or 'login'.
  kind TEXT NOT NULL,
  ip TEXT NOT NULL,
  -- Registration: the account a signed-in device adds a passkey to, or NULL with the handle and name of a new one.
  account_id INTEGER,
  user_handle TEXT,
  name TEXT,
  created_at INTEGER NOT NULL,
  used INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;
CREATE INDEX challenges_ip ON challenges (ip, kind, created_at);
CREATE INDEX challenges_created ON challenges (created_at);

-- The latest value a learner gave each item (a word's status, a card), opaque to the server. `value` NULL marks a
-- deletion; `at` is when the change was made, capped at the time the server received it.
CREATE TABLE items (
  account_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  key TEXT NOT NULL,
  value TEXT,
  at INTEGER NOT NULL,
  seq INTEGER NOT NULL,
  PRIMARY KEY (account_id, kind, key)
) WITHOUT ROWID;
CREATE INDEX items_account_seq ON items (account_id, seq);
