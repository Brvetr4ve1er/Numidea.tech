#!/usr/bin/env node
/**
 * The chat's knowledge pack (2026-12-06, thread "Put the chatbot on every page", owner's « full upgrade ») —
 * `node scripts/build-chat-kb.mjs` (`--check` exits 1 if api/_kb.js differs; check.mjs runs the same comparison).
 *
 * Writes api/_kb.js from the built French pages, so Yasser answers from what the site says rather than from a fact
 * card per kind of page: the home's services, tiers, FAQ, founder and work; the Studio's menu of 18 services with prices
 * and delays, its method and estimator; the Librairie's shelf and each course's description. French only: the model
 * answers in the visitor's language. It exports KB (the text, a second cached system block in api/yasser.js) and
 * AMOUNTS (every money figure in it, digits only): the route lets a price through only when it is one of these.
 * The underscore keeps Vercel from serving the file as a route.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './site.mjs';

const CHECK = process.argv.includes('--check');
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
const text = (h) => h.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|svg|template|noscript|button)\b[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<[^>]*aria-hidden="true"[^>]*>[^<]{0,4}<\/[a-z]+>/gi, ' ')
  .replace(/<(br|\/p|\/li|\/h\d|\/dt|\/dd|\/tr|\/summary|\/div|\/figcaption)\b[^>]*>/gi, '\n').replace(/<li\b[^>]*>/gi, '- ').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&rsquo;/g, '’').replace(/&laquo;/g, '«').replace(/&raquo;/g, '»')
  .replace(/[⁠⁦-⁩​]/g, '').replace(/[ \t  ]+/g, ' ').replace(/ *\n[ \n]*/g, '\n')
  .split('\n').map((l) => l.trim())
  // the page's furniture, not its facts: buttons, arrows, kanji labels, pixel sizes, counters
  .filter((l) => l && !/^[-–—→↗←·✦/|]+$/.test(l) && !/^(\d+ px|0|Demander mon Aperçu gratuit →|Voir le travail →|Ouvrir l’atlas|Derniers souvenirs|DA|€|\$)$/.test(l) && !/^[　-鿿\s]{1,3}$/.test(l))
  .filter((l) => !/^(Demander sur WhatsApp|Client .* Voir le travail →$|Détails et formules$|Chiffrer dans la console →$)/.test(l))
  .filter(function (l) { return this.has(l) ? false : (this.add(l), true); }, new Set())   // the Carte repeats each card's line in its details
  .join('\n').trim();
const section = (h, id) => {
  const i = h.search(new RegExp('<section[^>]*id="' + id + '"')); if (i < 0) throw new Error('no section #' + id);
  const re = /<(\/?)section\b[^>]*>/gi; re.lastIndex = i; let d = 0, m;
  while ((m = re.exec(h))) { d += m[1] ? -1 : 1; if (!d) return h.slice(i, m.index + m[0].length); }
  throw new Error('unclosed #' + id);
};
const meta = (h) => ((h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '').replace(/&rsquo;/g, '’');

const home = read('index.html'), hub = read('hub/index.html'), shelf = read('hub/lanterne/index.html');
const parts = [
  ['SERVICES ET APERÇU GRATUIT (page d’accueil, #services)', text(section(home, 'services'))],
  ['LES TROIS FORMULES DE SITE (page d’accueil, #pricing ; le détail sur /tarifs/)', text(section(home, 'pricing'))],
  ['LA CARTE DES 18 SERVICES DU STUDIO, AVEC PRIX ET DÉLAIS (/hub/, #carte)', text(section(hub, 'carte'))],
  ['LA MÉTHODE (/hub/, #process)', text(section(hub, 'process'))],
  ['FAQ (page d’accueil, #faq)', text(section(home, 'faq'))],
  ['LE FONDATEUR (page d’accueil, #founder)', text(section(home, 'founder'))],
  ['RÉALISATIONS (page d’accueil, #work)', text(section(home, 'work'))],
  ['LA LIBRAIRIE LANTERNE : LES COURS GRATUITS (/hub/lanterne/)', text(section(shelf, 'rayons')) + '\n' +
    ['argent', 'banque', 'cours-du-soir', 'marque', 'outils', 'route', 'web3', 'web3-modules'].map((f) => `- /hub/lanterne/${f}.html : ${meta(read(`hub/lanterne/${f}.html`))}`).join('\n')]
];
const KB = parts.map(([h, t]) => `## ${h}\n${t}`).join('\n\n');
// every money figure: digits only ("90 000 DA" -> "90000"), the price guard's allow-list
const AMOUNTS = [...new Set([...KB.matchAll(/(\d[\d\s.,]*\d|\d)\s*(?:–\s*\d[\d\s.,]*\d\s*)?(?:DA|€|\$|dinars?)/g)].flatMap((m) => m[0].split('–').map((x) => x.replace(/[^\d]/g, ''))).filter(Boolean))].sort((a, b) => a - b);

/* The game master's map (2026-12-21, plan step 13): each published book of the Librairie with its French title, its acts
   (district ids in order, side acts marked), each district's short name and sentence, and each mission's title. The chat
   reads a player's passeport against it (api/_player.js) to say where they stopped and which quest comes next. From the
   atlases (hub/src/lanterne/atlases), the shelf and the French dictionary, the same keys the book pages show. */
const flat = (o, p = '', out = {}) => {
  for (const [k, v] of Object.entries(o)) {
    const key = p ? p + '.' + k : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, key, out);
    else if (Array.isArray(v)) v.forEach((x, i) => (x && typeof x === 'object' ? flat(x, key + '.' + i, out) : (out[key + '.' + i] = x)));
    else out[key] = v;
  }
  return out;
};
const FR = flat(JSON.parse(read('hub/src/i18n/fr.json')));
const word = (k) => (typeof FR[k] === 'string' && !FR[k].startsWith('@') ? FR[k].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '');
const SHELF = JSON.parse(read('hub/src/lanterne/shelf.json'));
const QUESTS = {};
for (const b of SHELF.shelves.flatMap((s) => s.books)) {
  const f = `hub/src/lanterne/atlases/${b.slug}.json`;
  if (!existsSync(join(ROOT, f))) continue;
  const A = JSON.parse(read(f)), dk = (id, x) => ((A.districts[id] || {}).keys || {})[x] || `lant.at.${A.key}.d.${id}.${x}`;
  const ms = existsSync(join(ROOT, `hub/src/lanterne/missions/${b.slug}.fr.json`)) ? JSON.parse(read(`hub/src/lanterne/missions/${b.slug}.fr.json`)).missions || {} : {};
  QUESTS[b.slug] = {
    t: word(b.title).replace(/\.$/, '') || b.slug,
    acts: A.acts.map((a) => ({ side: !!a.side, d: a.districts })),
    d: Object.fromEntries(A.acts.flatMap((a) => a.districts).map((id) => [id, [word(dk(id, 'name')) || id, word(dk(id, 'sub')).slice(0, 90)].filter(Boolean).join(' · ')])),
    ms: Object.fromEntries(Object.entries(ms).map(([id, m]) => [id, String(m.title || id)]))
  };
}

const out = `// GENERATED by scripts/build-chat-kb.mjs from the built French pages: do not edit (npm run build rewrites it).
export const KB = ${JSON.stringify(KB)};
export const AMOUNTS = ${JSON.stringify(AMOUNTS)};
export const QUESTS = ${JSON.stringify(QUESTS)};
`;
const file = join(ROOT, 'api/_kb.js');
let old = ''; try { old = readFileSync(file, 'utf8'); } catch {}
if (CHECK) { if (old !== out) { console.error('api/_kb.js differs from the pages'); process.exit(1); } }
else { writeFileSync(file, out); console.log(`chat kb: ${KB.length} characters, ${AMOUNTS.length} amounts`); }
