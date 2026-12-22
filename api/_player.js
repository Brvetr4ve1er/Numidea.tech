/**
 * The player, as the game master reads them (2026-12-21, plan step 13 « Yasser becomes the game master »).
 *
 * api/yasser.js hands this a progress snapshot (the passeport's, read from D1 by its code, or the device's own keys when
 * the visitor has no passeport yet) and gets back a short card of FACTS for the chat's uncached system block: Encre,
 * rank, wallet, each book's progress, where they stopped, the missions they failed, and one next quest picked by fixed
 * rules here (not by the model), so Yasser hands out the same quest the site would. Nothing in it is invented: every
 * line comes from the snapshot, the game data (assets/nav/game.json) and the quest map (api/_kb.js QUESTS, built by
 * scripts/build-chat-kb.mjs from the atlases and the French dictionary).
 *
 * Same reading of a save as api/_encre.js (bookDone, the mission pass mark of hub/game.js): change them together.
 */
import { encreOf, bookDone, reader } from './_encre.js';
import { ENCRE } from './_shop.js';

const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

/* a mission's state from its book's « -ms » key: 'pass', 'fail' (tried, under two thirds) or '' (not tried) */
export function missionState(get, store, id) {
  const ms = get(store + '-ms'), r = isObj(ms) && isObj(ms[id]) ? ms[id].tr : null;
  if (!isObj(r) || typeof r.s !== 'number' || typeof r.n !== 'number' || r.n <= 0 || r.s > r.n) return '';
  const best = Math.max(r.s, typeof r.b === 'number' ? Math.min(r.b, r.n) : 0);
  return best >= Math.ceil(r.n * 2 / 3) ? 'pass' : 'fail';
}

/* The facts. D = game data, Q = QUESTS, keys = { 'numidea-…': raw string }, opt = { saved, wallet, spent }.
   Returns { encre, rank, next: { kind, book, id }, lines: [ … ] } */
export function readPlayer(D, Q, keys, opt = {}) {
  const get = reader(keys || {});
  const e = encreOf(D, get), names = (D.names && D.names.fr) || [];
  const books = D.books.filter((b) => Q[b.slug]).map((b) => {
    const q = Q[b.slug], done = bookDone(get, b), S = get(b.store);
    const all = b.acts.flatMap((a) => a.d), main = b.acts.filter((a) => !a.side).flatMap((a) => a.d);
    const touched = isObj(S) && isObj(S.d) ? Object.keys(S.d).filter((id) => all.includes(id)) : [];
    const half = touched.filter((id) => !done.includes(id));          // answered but the exercise not done
    const todo = main.find((id) => !done.includes(id)) || all.find((id) => !done.includes(id)) || null;
    const ms = Object.keys(q.ms || {}).map((id) => ({ id, st: missionState(get, b.store, id) }));
    return { slug: b.slug, t: q.t, n: done.length, of: all.length, started: done.length > 0 || touched.length > 0, half, todo, ms, q };
  });
  const save = get('numidea-save'), last = isObj(save) && typeof save.last === 'string' ? save.last : '';
  const eps = isObj(save) && isObj(save.ep) ? Object.keys(save.ep).filter((k) => isObj(save.ep[k]) && save.ep[k].done === true) : [];
  const seals = Array.isArray(get(D.seals.key)) ? new Set(get(D.seals.key).filter((x) => typeof x === 'string')).size : 0;
  const nextRank = D.ranks[e.rank] ? D.ranks[e.rank].at : null;

  /* the next quest, by fixed rules: a failed mission first (the lesson to explain), then the book they were reading,
     then the most advanced started book, then the shelf's start (the anti-scam book when nothing is started) */
  const failed = books.flatMap((b) => b.ms.filter((m) => m.st === 'fail').map((m) => ({ b, m })));
  const open = books.filter((b) => b.started && b.todo);
  const lastB = open.find((b) => b.slug === last) || open.sort((x, y) => y.n / y.of - x.n / x.of)[0] || null;
  let next;
  if (failed.length) next = { kind: 'retry', book: failed[0].b.slug, id: failed[0].m.id, say: `refaire la mission « ${failed[0].b.q.ms[failed[0].m.id]} » du livre « ${failed[0].b.t} » (épreuve ratée : expliquer d’abord l’idée, puis l’entraînement)` };
  else if (lastB) next = { kind: 'continue', book: lastB.slug, id: lastB.todo, say: `continuer « ${lastB.t} » au quartier « ${lastB.q.d[lastB.todo] || lastB.todo} »` };
  else {
    const fresh = books.find((b) => b.slug === 'banque' && !b.started) || books.find((b) => !b.started && b.todo);
    next = fresh ? { kind: 'start', book: fresh.slug, id: fresh.todo, say: `commencer « ${fresh.t} » par « ${fresh.q.d[fresh.todo] || fresh.todo} »` } : { kind: 'done', book: '', id: '', say: 'tous les livres sont finis : proposer les enquêtes de nuit, La Carte, ou un vrai projet' };
  }

  const wallet = typeof opt.wallet === 'number' ? opt.wallet : null;
  const lines = [
    opt.saved ? 'Source: their passeport, read from the server (trusted).' : 'Source: this device only; they have no passeport yet, so this progress lives in one browser (a passeport on the Librairie page keeps it: suggest it once if they have played a fair amount).',
    `Encre earned: ${e.encre}. Rank ${e.rank} of ${D.ranks.length}${names[e.rank - 1] ? ` (« ${names[e.rank - 1]} »)` : ''}${nextRank != null ? `; next rank at ${nextRank} Encre (${nextRank - e.encre} to go)` : '; top rank'}.`,
    wallet != null ? `Encre wallet (earned minus spent at the Comptoir): ${wallet}. ${wallet >= ENCRE.min ? `That is enough to spend at the Comptoir (from ${ENCRE.min} Encre, up to ${Math.round(ENCRE.cap * 100)} % of an order, 1 Encre = ${ENCRE.da} DA off).` : `Spending starts at ${ENCRE.min} Encre.`}`
      : (e.encre >= ENCRE.min ? `Without a passeport the Encre cannot be spent at the Comptoir yet: a passeport (free, one code) unlocks spending from ${ENCRE.min} Encre.` : ''),
    books.some((b) => b.started) ? 'Books started: ' + books.filter((b) => b.started).map((b) => `« ${b.t} » ${b.n}/${b.of} districts`).join('; ') + `. Not started: ${books.filter((b) => !b.started).map((b) => `« ${b.t} »`).join(', ') || 'none'}.` : 'No book started yet.',
    ...books.filter((b) => b.half.length).slice(0, 3).map((b) => `Stopped mid-way in « ${b.t} »: ${b.half.slice(0, 3).map((id) => `« ${b.q.d[id] || id} »`).join(', ')} (answered, exercise not done).`),
    failed.length ? 'Missions failed (test under two thirds): ' + failed.slice(0, 3).map(({ b, m }) => `« ${b.q.ms[m.id]} » (${b.t})`).join('; ') + '.' : '',
    eps.length ? `Story episodes finished: ${eps.length}.` : '',
    seals ? `Kūro seals found: ${seals} of ${D.seals.n}.` : '',
    last ? `Last book opened: « ${(Q[last] || {}).t || last} ».` : '',
    `NEXT QUEST (the site's pick, hand out this one): ${next.say}.`
  ].filter(Boolean);
  return { encre: e.encre, rank: e.rank, wallet, next, lines };
}

/* the go button that leads to a book (api/yasser.js GO) */
export const BOOK_GO = { banque: 'banque', marque: 'marque', web3: 'web3', 'web3-modules': 'web3', argent: 'argent', route: 'route', 'cours-du-soir': 'soir', jeu: 'jeu' };
