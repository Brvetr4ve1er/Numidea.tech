-- The passeport (2026-12-21): a player's progress kept on the server, behind a code they hold (no account, no password).
-- Written and read by api/passeport.js through api/_passeport.js; other handlers (the chat, La Carte) read it with
-- readPasseport() from api/_passeport.js, never with their own SQL, so this shape has one owner.
--
-- id       SHA-256 (hex) of the normalised code. The code itself is never stored: a copy of this table opens no save.
-- keys     the snapshot: a JSON object { "numidea-…": "<the raw localStorage string>" } of the progress keys only
--          (api/_passeport.js SYNC_KEY); preferences (language, theme, sound) stay on each device.
-- encre    Encre EARNED, added up on the server from the snapshot (api/_encre.js, the port of hub/game.js compute).
--          A save that would lower it is refused: progress on the server never goes backwards.
-- rank     the rank that Encre gives (1..10), for readers that only want the badge.
-- spent    Encre spent at the Comptoir (sum of orders.encre_used for this passeport). Wallet = encre - spent.
CREATE TABLE IF NOT EXISTS passeport (
  id          TEXT PRIMARY KEY,
  keys        TEXT    NOT NULL DEFAULT '{}',
  encre       INTEGER NOT NULL DEFAULT 0,
  rank        INTEGER NOT NULL DEFAULT 1,
  spent       INTEGER NOT NULL DEFAULT 0 CHECK (spent >= 0),
  v           INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT    NOT NULL,
  updated_at  TEXT    NOT NULL,
  CHECK (spent <= encre)
);
