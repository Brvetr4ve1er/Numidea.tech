-- D1 database "numidea" (binding DB on the numidea-tech Worker), 2026-12-21.
-- One database for the site; each feature owns its own numbered migration:
--   0001_contact.sql   the contact form (api/contact.js)
--   0002_passeport.sql the passeport save, 0003_orders.sql the Comptoir orders (thread "Save progress and spend Encre")
-- Applied with: npx wrangler d1 migrations apply numidea --remote

-- Every message sent through the home's contact form (FR, EN, AR).
-- ref is the visitor's « reçu » number (NL-YYMMDD-XXXX), shown to them and quoted on WhatsApp.
-- ip_hash is a salted SHA-256 of the address, used only for the per-visitor brake; the address itself is never kept.
-- mail is what happened to the studio's notification: sent, off (no email binding yet), failed.
CREATE TABLE IF NOT EXISTS contact_messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  ref        TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  message    TEXT NOT NULL,
  lang       TEXT NOT NULL DEFAULT 'fr',
  way        TEXT,            -- how they came in: prev (Aperçu), tier, est (estimator), carried, brief-*, or empty
  source     TEXT,            -- the lead source line (ad code, referrer) the page already computes
  page       TEXT,            -- the path the form was sent from
  ip_hash    TEXT,
  mail       TEXT NOT NULL DEFAULT 'pending',
  mail_error TEXT,
  status     TEXT NOT NULL DEFAULT 'new'   -- new, replied, archived (set by hand from the dashboard)
);
CREATE INDEX IF NOT EXISTS contact_messages_created ON contact_messages (created_at);
CREATE INDEX IF NOT EXISTS contact_messages_ip ON contact_messages (ip_hash, created_at);
