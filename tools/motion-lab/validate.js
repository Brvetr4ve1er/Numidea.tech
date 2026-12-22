/* Numedia Labs — the motion preset validator (2026-12-18).
   One file for the three places a preset is checked: the tuning editor's import and
   export (tools/motion-lab/), npm run check (scripts/motion-check.mjs) and the tests.
   validate(preset) → { ok, errors: ['path: what is wrong'] }. Strict: an unknown
   field is an error, so a typo never ships silently.

   A preset is the JSON assets/motion/motion.js plays:
   {
     "format": "nl-motion/1",
     "id": "hero-arrival",            slug, the file's name
     "root": ".nh",                   the element the targets are looked up in
     "duration": 3600,                ms, at most 5000 (an autoplaying sequence ends before 5 s: WCAG 2.2.2 then needs no pause button)
     "seed": 7,                       drives each track's jitter, so a replay is identical
     "guard": [".offer-cta a"],       the call(s) to action: no track may touch them, their ancestors or descendants
     "tracks": [
       { "target": ".nh-seal", "prop": "scale", "jitter": 0,
         "keys": [ { "t": 2600, "v": 1 }, { "t": 2760, "v": 1.3, "ease": "out" }, { "t": 3000, "v": 1, "ease": [0.22,1,0.36,1] } ] }
     ]
   }
   A key's ease shapes the segment that arrives at that key. Eases: a name (linear, ease, in, out,
   inOut, enter, exit, snap, back), [x1,y1,x2,y2] with x1,x2 in 0..1, or {"steps": n}.
   Every track starts and ends at its property's rest value (x 0, scale 1, opacity 1, clip 1…):
   the page's static paint is then the first and the last frame, which is what visitors without
   JavaScript, with reduced motion, or after the sequence see. A track that must start away from
   rest (a reveal) sets "enter": true; it must still end at rest. */

export const FORMAT = 'nl-motion/1';
export const MAX_DURATION = 5000;
export const PROPS = {
  x: { rest: 0, min: -400, max: 400, unit: 'px' },
  y: { rest: 0, min: -400, max: 400, unit: 'px' },
  rotate: { rest: 0, min: -360, max: 360, unit: 'deg' },
  scale: { rest: 1, min: 0, max: 4, unit: '×' },
  sx: { rest: 1, min: 0, max: 4, unit: '×' },
  sy: { rest: 1, min: 0, max: 4, unit: '×' },
  opacity: { rest: 1, min: 0, max: 1, unit: '' },
  brightness: { rest: 1, min: 0, max: 8, unit: '×' },
  clip: { rest: 1, min: 0, max: 1, unit: '' }
};
export const EASES = ['linear', 'ease', 'in', 'out', 'inOut', 'enter', 'exit', 'snap', 'back'];
// what people reach for and why it is refused: each moves boxes, so the page shifts
const LAYOUT = { width: 'scale or sx', height: 'scale or sy', top: 'y', left: 'x', right: 'x', bottom: 'y', margin: 'x or y', padding: 'scale', 'font-size': 'scale', display: 'opacity', 'pointer-events': 'nothing: the player never changes what can be clicked', visibility: 'opacity' };

const TOP = ['format', 'id', 'root', 'duration', 'seed', 'guard', 'tracks', 'note'];
const TRACK = ['target', 'prop', 'keys', 'jitter', 'enter', 'note'];
const KEY = ['t', 'v', 'ease'];
const isNum = (n) => typeof n === 'number' && Number.isFinite(n);
const isSel = (s) => typeof s === 'string' && s.trim().length > 0 && s.length <= 200 && !/[{}<>]/.test(s);

export function checkEase(e) {
  if (e === undefined) return null;
  if (typeof e === 'string') return EASES.includes(e) ? null : `unknown ease "${e}" (one of ${EASES.join(', ')})`;
  if (Array.isArray(e)) {
    if (e.length !== 4 || !e.every(isNum)) return 'a cubic-bezier is four numbers';
    if (e[0] < 0 || e[0] > 1 || e[2] < 0 || e[2] > 1) return 'a cubic-bezier\'s x1 and x2 are between 0 and 1';
    if (e[1] < -2 || e[1] > 3 || e[3] < -2 || e[3] > 3) return 'a cubic-bezier\'s y1 and y2 stay between -2 and 3';
    return null;
  }
  if (e && typeof e === 'object') {
    const ks = Object.keys(e);
    if (ks.length !== 1 || ks[0] !== 'steps') return 'an ease object is {"steps": n}';
    return Number.isInteger(e.steps) && e.steps >= 1 && e.steps <= 200 ? null : 'steps is a whole number from 1 to 200';
  }
  return 'an ease is a name, [x1,y1,x2,y2] or {"steps": n}';
}

export function validate(p) {
  const errors = [];
  const err = (path, m) => errors.push(`${path}: ${m}`);
  if (!p || typeof p !== 'object' || Array.isArray(p)) return { ok: false, errors: ['preset: not a JSON object'] };
  for (const k of Object.keys(p)) if (!TOP.includes(k)) err(k, 'unknown field');
  if (p.format !== FORMAT) err('format', `must be "${FORMAT}"`);
  if (typeof p.id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,47}$/.test(p.id)) err('id', 'lowercase letters, digits and hyphens, 1-48');
  if (!isSel(p.root)) err('root', 'a CSS selector');
  if (!isNum(p.duration) || p.duration <= 0) err('duration', 'a positive number of milliseconds');
  else if (p.duration > MAX_DURATION) err('duration', `at most ${MAX_DURATION} ms: an autoplaying sequence ends within 5 s`);
  if (p.seed !== undefined && !(Number.isInteger(p.seed) && p.seed >= 0 && p.seed <= 4294967295)) err('seed', 'a whole number from 0 to 4294967295');
  if (!Array.isArray(p.guard) || !p.guard.length) err('guard', 'name the call to action (at least one selector)');
  else p.guard.forEach((g, i) => { if (!isSel(g)) err(`guard[${i}]`, 'a CSS selector'); });
  if (p.note !== undefined && typeof p.note !== 'string') err('note', 'text');
  if (!Array.isArray(p.tracks) || !p.tracks.length) { err('tracks', 'at least one track'); return { ok: !errors.length, errors }; }
  if (p.tracks.length > 64) err('tracks', 'at most 64');
  const seen = new Set();
  p.tracks.forEach((tr, i) => {
    const at = `tracks[${i}]`;
    if (!tr || typeof tr !== 'object' || Array.isArray(tr)) return err(at, 'an object');
    for (const k of Object.keys(tr)) if (!TRACK.includes(k)) err(`${at}.${k}`, 'unknown field');
    if (!isSel(tr.target)) err(`${at}.target`, 'a CSS selector');
    else if (Array.isArray(p.guard) && p.guard.includes(tr.target)) err(`${at}.target`, 'is a guard (the call to action): it never moves');
    const def = PROPS[tr.prop];
    if (!def) {
      const why = LAYOUT[tr.prop];
      err(`${at}.prop`, why ? `"${tr.prop}" moves the layout; use ${why}` : `unknown property "${tr.prop}" (one of ${Object.keys(PROPS).join(', ')})`);
    }
    const dup = `${tr.target}|${tr.prop}`;
    if (seen.has(dup)) err(at, `a second ${tr.prop} track on ${tr.target}; merge their keys`);
    seen.add(dup);
    if (tr.jitter !== undefined && !(isNum(tr.jitter) && tr.jitter >= 0 && tr.jitter <= 1000)) err(`${at}.jitter`, 'ms from 0 to 1000');
    if (tr.enter !== undefined && typeof tr.enter !== 'boolean') err(`${at}.enter`, 'true or false');
    if (tr.note !== undefined && typeof tr.note !== 'string') err(`${at}.note`, 'text');
    if (!Array.isArray(tr.keys) || tr.keys.length < 2) return err(`${at}.keys`, 'at least two keys');
    if (tr.keys.length > 200) err(`${at}.keys`, 'at most 200');
    let prev = -Infinity;
    tr.keys.forEach((k, j) => {
      const kat = `${at}.keys[${j}]`;
      if (!k || typeof k !== 'object' || Array.isArray(k)) return err(kat, 'an object {t, v, ease}');
      for (const f of Object.keys(k)) if (!KEY.includes(f)) err(`${kat}.${f}`, 'unknown field');
      if (!isNum(k.t) || k.t < 0) err(`${kat}.t`, 'ms, 0 or more');
      else {
        if (isNum(p.duration) && k.t > p.duration) err(`${kat}.t`, `after the end (${p.duration} ms)`);
        if (k.t < prev) err(`${kat}.t`, 'keys go in time order');
        prev = k.t;
      }
      if (!isNum(k.v)) err(`${kat}.v`, 'a number');
      else if (def && (k.v < def.min || k.v > def.max)) err(`${kat}.v`, `${tr.prop} stays from ${def.min} to ${def.max}`);
      const e = checkEase(k.ease); if (e) err(`${kat}.ease`, e);
    });
    if (def && isNum(tr.keys[0]?.v) && isNum(tr.keys.at(-1)?.v)) {
      const jit = tr.jitter || 0;
      if (tr.keys.at(-1).v !== def.rest) err(`${at}.keys`, `the last key must be at rest (${tr.prop} ${def.rest}), so the static page is the last frame`);
      if (!tr.enter && tr.keys[0].v !== def.rest) err(`${at}.keys`, `the first key must be at rest (${tr.prop} ${def.rest}); a reveal sets "enter": true`);
      if (isNum(p.duration) && isNum(tr.keys.at(-1).t) && tr.keys.at(-1).t + jit > p.duration) err(`${at}.jitter`, 'can push the last key past the end');
    }
  });
  return { ok: !errors.length, errors };
}

// the editor's export: stable key order and one line per key, so two exports of one preset are the same bytes
// and the shipped file stays small (it counts against the published set's ceiling, scripts/check.mjs)
export function serialize(p) {
  const order = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
  const j = (v) => JSON.stringify(v);
  const head = order(p, TOP.filter((k) => k !== 'tracks'));
  const lines = Object.entries(head).map(([k, v]) => `  ${j(k)}: ${j(v)}`);
  const tracks = p.tracks.map((tr) => {
    const o = order(tr, TRACK.filter((k) => k !== 'keys'));
    const keys = tr.keys.map((k) => '      ' + j(order(k, KEY))).join(',\n');
    return `    {${Object.entries(o).map(([k, v]) => `${j(k)}: ${j(v)}`).join(', ')}, "keys": [\n${keys}\n    ]}`;
  });
  lines.push(`  "tracks": [\n${tracks.join(',\n')}\n  ]`);
  return `{\n${lines.join(',\n')}\n}\n`;
}
