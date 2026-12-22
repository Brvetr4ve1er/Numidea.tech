-- Comptoir orders (2026-12-21): every bag sent from /comptoir/ becomes a numbered order here before WhatsApp opens.
-- Written by api/order.js. No name, phone or e-mail is stored: the buyer is reached on the WhatsApp thread the order opens.
--
-- ref          the order number shown to the buyer and in the WhatsApp text, N-YYYYMMDD-XXXX (comptoir.js newRef()).
-- k            a random key the buyer's link carries (/comptoir/?order=<ref>&k=<k>), so order numbers cannot be walked.
-- lines        JSON [{ id, qty, da }] as priced by the server (api/_shop.js price), never as sent by the page.
-- encre_used   Encre taken from the passeport for this order (0 when none); encre_da the dinars it took off.
-- status       new → confirmed → paid → done, or cancelled (the owner moves it; a cancelled order gives its Encre back).
CREATE TABLE IF NOT EXISTS orders (
  ref          TEXT PRIMARY KEY,
  k            TEXT    NOT NULL,
  created_at   TEXT    NOT NULL,
  lang         TEXT    NOT NULL DEFAULT 'fr',
  cur          TEXT    NOT NULL,
  part         TEXT    NOT NULL DEFAULT 'full',
  route        TEXT,
  lines        TEXT    NOT NULL,
  combos       TEXT    NOT NULL DEFAULT '[]',
  code         TEXT,
  code_da      INTEGER NOT NULL DEFAULT 0,
  encre_used   INTEGER NOT NULL DEFAULT 0 CHECK (encre_used >= 0),
  encre_da     INTEGER NOT NULL DEFAULT 0,
  total_da     INTEGER NOT NULL,
  due_da       INTEGER NOT NULL,
  amount       TEXT    NOT NULL,
  passeport_id TEXT REFERENCES passeport(id),
  status       TEXT    NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'confirmed', 'paid', 'done', 'cancelled')),
  updated_at   TEXT    NOT NULL
);
CREATE INDEX IF NOT EXISTS orders_by_passeport ON orders (passeport_id);
CREATE INDEX IF NOT EXISTS orders_by_day ON orders (created_at);
