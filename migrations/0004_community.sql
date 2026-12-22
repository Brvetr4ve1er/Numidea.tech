-- La Carte's community counter (2026-12-21, plan step 14 « La Carte that lives »): what every player did this week, summed.
-- Written by api/community.js (POST: a device reports what it finished since its last report, a few at a time, braked per
-- address) and read by the same route (GET), shown on La Carte. No player, code or address is stored: a week, a kind, a sum.
--
-- week   the ISO date (UTC) of that week's Monday, « 2026-12-21 »
-- what   'scams'   traps beaten: a district of « Ma banque, sans piège », a passed mission of that book, a story episode
--        'lessons' every district finished, in any book of the Librairie
-- n      the sum
CREATE TABLE IF NOT EXISTS community (
  week  TEXT    NOT NULL,
  what  TEXT    NOT NULL CHECK (what IN ('scams', 'lessons')),
  n     INTEGER NOT NULL DEFAULT 0 CHECK (n >= 0),
  PRIMARY KEY (week, what)
);
