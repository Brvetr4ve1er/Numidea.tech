/**
 * Encre, added up on the server (2026-12-21): the same sum hub/game.js makes in the browser (its CORE, compute()),
 * run on a passeport's snapshot so the server knows what a player has earned without trusting a number from the page.
 *
 * This is a port, line for line, of compute() and its helpers in hub/game.js. A Worker cannot eval the browser file,
 * so the logic lives twice; scripts/passeport-test.mjs runs both on the same saves (game-sim's visitor and random
 * ones) and fails on the first difference. Change one, change the other.
 *
 * D is the game data the build writes (assets/nav/game.json, the shelf's #game-data). get(key) returns the parsed
 * value of a progress key, or null.
 */
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const isInt = (x, lo, hi) => typeof x === 'number' && x === Math.floor(x) && x >= lo && x <= hi;

export function bookDone(get, b) {
  const S = get(b.store), ids = [].concat(...b.acts.map((a) => a.d));
  if (isObj(S) && S.v === 1 && isObj(S.d)) return ids.filter((id) => { const r = S.d[id]; return !!(r && r.a && r.x); });
  const got = [];
  [].concat(b.migrate || []).forEach((k) => { const old = get(k); if (Array.isArray(old)) old.forEach((id) => { if (ids.indexOf(id) > -1 && got.indexOf(id) < 0) got.push(id); }); });
  return got;
}

function enqXp(get, store) {
  const S = get(store); let n = 0;
  if (!isObj(S) || !isObj(S.by)) return 0;
  Object.keys(S.by).forEach((k) => { const e = S.by[k]; if (isObj(e) && Array.isArray(e.x)) e.x.forEach((x) => { if (isInt(x, 0, 1e6)) n += x; }); });
  return n;
}

export function rankAt(D, encre) { let r = 1; D.ranks.forEach((R, i) => { if (encre >= R.at) r = i + 1; }); return r; }

/* the episodes finished, as hub/game.js load() keeps them from 'numidea-save' (only the count matters here) */
function episodes(get) {
  const s = get('numidea-save');
  if (!isObj(s) || !isObj(s.ep)) return 0;
  return Object.keys(s.ep).filter((k) => /^[a-z0-9-]{1,40}$/.test(k) && isObj(s.ep[k]) && s.ep[k].done === true).length;
}

/* { encre, rank (earned), parts } */
export function encreOf(D, get) {
  const P = { district: 0, side: 0, act: 0, book: 0, enq: 0, seal: 0, episode: 0, arcade: 0, mission: 0 }, pts = D.pts;
  D.books.forEach((b) => {
    const got = bookDone(get, b); let all = 0;
    b.acts.forEach((a) => {
      const n = a.d.filter((id) => got.indexOf(id) > -1).length;
      all += a.d.length;
      if (a.side) P.side += n; else P.district += n;
      if (n === a.d.length) P.act++;
    });
    if (got.length === all) P.book++;
  });
  const xp = D.enq ? enqXp(get, D.enq.store) : 0;
  const seals = get(D.seals.key); let ns = 0;
  if (Array.isArray(seals)) seals.forEach((x, i) => { if (typeof x === 'string' && seals.indexOf(x) === i) ns++; });
  P.enq = Math.floor(xp / pts.enqDiv);
  P.seal = Math.min(ns, D.seals.n);
  P.episode = episodes(get);
  const ar = D.arcade ? get(D.arcade.key) : null;
  if (ar && typeof ar === 'object' && ar.g && typeof ar.g === 'object') D.arcade.ids.forEach((id) => { const x = ar.g[id]; if (x && typeof x === 'object' && x.clear) P.arcade++; });
  Object.keys(D.missions || {}).forEach((slug) => {
    const bk = D.books.filter((x) => x.slug === slug)[0], ms = bk ? get(bk.store + '-ms') : null;
    if (!isObj(ms)) return;
    D.missions[slug].forEach((id) => {
      const r = isObj(ms[id]) ? ms[id].tr : null;
      if (isObj(r) && typeof r.s === 'number' && typeof r.n === 'number' && r.n > 0 && r.s <= r.n && Math.max(r.s, typeof r.b === 'number' ? Math.min(r.b, r.n) : 0) >= Math.ceil(r.n * 2 / 3)) P.mission++;
    });
  });
  const encre = P.district * pts.district + P.side * pts.side + P.act * pts.act + P.book * pts.book + P.enq + P.seal * pts.seal
    + P.episode * pts.episode + P.arcade * (pts.arcade || 0) + P.mission * (pts.mission || 0);
  return { encre, rank: rankAt(D, encre), parts: P };
}

/* a get() over a snapshot { key: raw string } */
export const reader = (keys) => (k) => {
  if (!keys || typeof keys[k] !== 'string') return null;
  try { return JSON.parse(keys[k]); } catch { return null; }
};
