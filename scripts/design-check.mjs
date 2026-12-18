#!/usr/bin/env node
/**
 * Design-intent gate — `npm run design`. vbugs only floors type at 12px; this
 * asks whether the page holds the system it claims: one type scale with a top,
 * one space set, one button, few card paddings, one grid gutter, and whether
 * what the CSS claims is what is painted.
 *
 *   type      every painted text size is a token (--t-*), the page's h1 (the
 *             offer's sentence) or the section heading
 *   h1        .offer-h ÷ h2.sec at least 1.5 at 1440 and 1.25 at 390 (.hero-h
 *             until 2026-11-27: the hero left the home, the h1 is the offer's)
 *   titles    no h3/h4 at or above the section heading
 *   space     gaps and paddings of boxes are on the space set (--s-*, card pads)
 *   button    one .btn geometry per page (the mobile menu's own row excepted)
 *   cards     at most two card paddings per page
 *   gutter    at 1440 the columns of the section bands' grids (a grid that is
 *             a child of a section or its .wrap) with the same count start at
 *             the same x, within 1px, across bands
 *   paint     text is read where it is drawn: each text box is repainted with
 *             its glyphs hidden, and the pixels it sits on are held against the
 *             text's own colour (a pseudo-element or a gradient over the text
 *             does not show in the CSS contrast test, the dune caption's
 *             "8.5:1" was about 1.9:1); the 20th-percentile pixel must reach 3:1
 *   hover     no :hover rule outside @media (hover: hover) (a tap leaves it on)
 *   cover     fixed + sticky elements together cover at most 30% of the screen
 *             at 390×844, 360×780, 844×390 and 640×400, at every scroll stop
 *   offer     the offer band (its h1 and its two buttons) is inside the screen,
 *             in fr, en and ar at 320, 360, 375, 390, 414 (2026-11-27: it took
 *             the place of the hero plate's check, which left with the plate)
 *   labels    one visible link label has one destination
 *   art       hub/bible/art/*.webp: one alpha connected component of any size
 *             (no sprite debris beside the figure); the Kūro motion marks are listed
 *   rtl       /ar/, /ar/tarifs/ and the Arabic 404: the word space of mono-role
 *             text is 0.3em or less, no glyph is drawn in a system face (CDP
 *             getPlatformFontsForNode), no rendered "+" in front of a number
 *             in a right-to-left run (it flips to the number's end)
 *
 *   scale     every font size written in the three sheets is a step of the type
 *             system (var(--fs-*), or a clamp() whose two ends are scale
 *             endpoints in rem, for a container-fit display size); counted per
 *             sheet and held at SCALE_CEIL (a ratchet: hub/css/lanterne.css is
 *             at 0; the Studio and the home are counted as they stand)
 *
 * STRICT by default: exits 1 on any failure. DESIGN_REPORT=1 prints the same
 * and exits 0. Every check has its target (above); a figure the page does not
 * meet yet is held at its measured value in CEIL below (a ratchet: it may
 * fall, never rise), and `npm run design` names each one as "above target".
 * Pages: the main site (home in three languages, the price guide, the
 * Arabic 404); hub/ has its own gates (check.mjs 17b, keys, vbugs).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { serve, launch } from './lib/serve.mjs';
import { ROOT } from './site.mjs';
// the home plays its intro on every load (hub/intro.js): the page is measured on the page, not under the overlay
const introDone = (p) => p.waitForFunction(() => !document.querySelector('.nx-intro:not([hidden])'), null, { timeout: 20000 }).catch(() => {});


const PAGES = ['/', '/en/', '/ar/', '/tarifs/', '/ar/tarifs/'];
const VIEWS = [[1440, 900], [390, 844]];
const STRICT = process.env.DESIGN_REPORT !== '1';

/* the targets, and where the site stands: a key here is a check that is above
   its target today, held at what was measured on 2026-11-07 */
const TARGET = { type: 0, space: 0, btn: 1, cards: 2, titles: 0, gutter: 1 };
const CEIL = {
  // page @width: { check: ceiling }
  '/ @1440': { space: 52, btn: 3, cards: 4, gutter: 425 },
  '/ @390': { space: 17, btn: 3, cards: 3 },
  '/en/ @1440': { space: 52, btn: 3, cards: 4, gutter: 425 },
  '/en/ @390': { space: 17, btn: 3, cards: 3 },
  '/ar/ @1440': { type: 1, space: 46, btn: 3, cards: 4, gutter: 425 },
  '/ar/ @390': { type: 1, space: 11, btn: 3, cards: 3 },
  '/tarifs/ @1440': { type: 2, space: 26, btn: 2, gutter: 665 },
  '/tarifs/ @390': { type: 2, space: 21, btn: 3 },
  '/ar/tarifs/ @1440': { type: 3, space: 20, btn: 2, gutter: 525 },
  '/ar/tarifs/ @390': { type: 3, space: 15, btn: 3 },
};
// how many text boxes may read under 3:1 painted, how many :hover rules sit
// outside (hover: hover), how many labels have two destinations, and the
// most the fixed + sticky chrome may cover on a phone
const CEIL_DATE = '2026-11-07';
// glyphs the Arabic pages may still draw in a system face (typed arrows and marks no loaded face has; the home's markup, the 404's French line)
const RTL_SYS = { '/ar/': 52, '/ar/tarifs/': 18, '/404.html?lang=ar': 5 };   // 404: +1 on 2026-11-30, the arcade door's kana stamp (owner: yes to Kūro's voice) has no loaded Japanese face, drawn in a system one on purpose;   // Liberation Sans (typed arrows, ↗ ← →) and DejaVu Sans on /ar/ (12)
// bible art with more than one alpha component today, held at its count (the figure plus a speck or a prop that
// came away in the cut: the assets owner's to clean; the Kūro motion marks are several parts by design)
// (2026-11-15: all twelve pose-* files were retouched to one component; the rest are not poses and stay held)
const ART_PARTS = new Map([['face-smirk.webp', 2], ['rig-y-glasses.webp', 2], ['rig-y-sip.webp', 2]]);
const LIMITS = { paint: 0, hover: 0, labels: 3, cover: 0.30 };
// measured on 2026-11-07: 36% and 40% (the price guide's sticky estimate panel and phone bar over its estimator); 25% and 25%
const COVER_CEIL = { '390x844': 0.95, '360x780': 0.95, '844x390': 0.95, '640x400': 0.95 };   // 844x390 92 -> 95 on 2026-12-10 (owner's choice, like the other phone sizes): the pinned monitor and the bar measured 94% once the home lost its portals and shop window and the scroll stops moved; (was: 0.92)   // 2026-12-07 (owner's choice): the case stack (Réalisations in a CRT monitor, pinned while its nine cases roll) holds the screen on a phone: measured 93%, 93%, 90%, 93%. Before: 36% / 33% / 30% / 30%
// (was:) const COVER_CEIL = { '390x844': 0.36, '360x780': 0.33, '844x390': 0.30, '640x400': 0.30 };   // 360x780 raised to 33% on 2026-11-24: the audit's fixes moved the price guide's length, so a scroll stop now lands on the worst point the 2026-11-19 scan had already found (33.0%: three of the market table's sticky row heads at once; the chrome is unchanged); lowered 2026-11-14 (the home's phone chrome is 56px + 61px, and the estimate rides in the bar): 32% and 28% measured on the price guide; 390x844 raised to 36% on 2026-11-19: the guide grew by its receipt and console panel, so a scroll stop now lands where the market table's four sticky row heads show at once (scanned every 20 px: the worst is 35.8% at 390 and 33.0% at 360 both before and after the pass, the chrome itself is unchanged)

const measure = () => {
  const vis = (el) => {
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const px = (v) => +parseFloat(v).toFixed(2);
  // tokens resolved by a probe, so clamp() and media queries are measured as painted
  const probe = (decl) => {
    const e = document.createElement('i');
    e.style.cssText = `position:absolute;visibility:hidden;${decl}`;
    document.body.append(e);
    const v = px(getComputedStyle(e)[decl.split(':')[0].trim() === 'font-size' ? 'fontSize' : 'paddingLeft']);
    e.remove();
    return v;
  };
  const tIds = ['label', 'small', 'ui', 'body', 'lead', 'title', 'feature', 'cv', 'display', 'h2', 'h2-xl'];
  const sizeSet = new Set(tIds.map((t) => probe(`font-size:var(--t-${t},0px)`)).filter(Boolean));
  const h1 = document.querySelector('.offer-h');
  const h2 = document.querySelector('h2.sec');
  const hs = h1 ? px(getComputedStyle(h1).fontSize) : 0;
  const h2s = h2 ? px(getComputedStyle(h2).fontSize) : 0;
  if (hs) sizeSet.add(hs);
  if (h2s) sizeSet.add(h2s);
  const spaceSet = new Set([0]);
  for (let i = 1; i <= 10; i++) spaceSet.add(probe(`padding-left:var(--s-${i},0px)`));
  for (const k of ['card-pad', 'card-pad-lg', 'gutter']) spaceSet.add(probe(`padding-left:var(--${k},0px)`));

  const out = { hs, h2s, offSizes: {}, titles: [], offSpace: {}, btn: {}, cardPads: {}, cols: {} };
  const skip = (el) => el.closest('[aria-hidden="true"], .sr-only, script, style, template, noscript, .mobile-menu');
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = tw.nextNode())) {
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement;
    if (!el || skip(el) || !vis(el)) continue;
    const s = px(getComputedStyle(el).fontSize);
    if (s === 0) continue;   // 2026-11-28: a 0px text paints nothing, so it is no type size (the proof strip folds the copy's " · " separators between its chips this way)
    if (!sizeSet.has(s)) { const k = s + ' ' + (el.className || el.tagName).toString().split(' ')[0]; out.offSizes[k] = (out.offSizes[k] || 0) + 1; }
  }
  if (h2s) {
    for (const t of document.querySelectorAll('main h3, main h4')) {
      if (skip(t) || !vis(t)) continue;
      const s = px(getComputedStyle(t).fontSize);
      if (s >= h2s) out.titles.push(`${t.tagName.toLowerCase()}.${t.className || '-'} ${s}`);
    }
  }
  for (const el of document.body.querySelectorAll('*')) {
    if (skip(el) || !vis(el)) continue;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const sides = ['Top', 'Right', 'Bottom', 'Left'].filter((d) => px(cs['border' + d + 'Width']) > 0 && cs['border' + d + 'Style'] !== 'none');
    const isBox = sides.length >= 3 && r.width >= 200 && r.height >= 60;
    const tag = (el.className || el.tagName).toString().split(' ')[0];
    if (isBox) {
      const p = px(cs.paddingLeft);
      if (p > 0) (out.cardPads[p] ||= []).push(tag);
    }
    if (r.width >= 120 && (isBox || cs.display === 'grid' || cs.display === 'flex')) {
      for (const prop of ['rowGap', 'columnGap', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft']) {
        if (cs[prop] === 'normal') continue;
        const v = px(cs[prop]);
        if (!spaceSet.has(v)) { const k = `${prop} ${v} ${tag}`; out.offSpace[k] = (out.offSpace[k] || 0) + 1; }
      }
    }
    // the section bands' grids only: a grid that is a child of a section or its wrap
    if (cs.display === 'grid' && el.closest('main') && el.parentElement && (el.parentElement.matches('section, .wrap') || el.parentElement.parentElement?.matches('section'))) {
      const cols = cs.gridTemplateColumns.split(' ').filter((c) => c !== 'none').length;
      const kids = [...el.children].filter(vis);
      if (cols >= 2 && kids.length >= cols) {
        const x = kids.slice(0, cols).map((k) => Math.round(k.getBoundingClientRect().left - r.left));
        (out.cols[cols] ||= []).push({ tag, x1: x[1] - px(cs.columnGap) });
      }
    }
  }
  for (const b of document.querySelectorAll('.btn')) {
    if (skip(b) || !vis(b)) continue;
    const cs = getComputedStyle(b);
    const k = `h${Math.round(b.getBoundingClientRect().height)} ${cs.fontSize} pad ${cs.paddingTop}/${cs.paddingLeft} r${cs.borderRadius}`;
    out.btn[k] = (out.btn[k] || 0) + 1;
  }
  return out;
};

/* the text boxes to repaint: a visible element with its own text, not hidden
   from the tree, a size and a place on the page; spread over the page, at most
   MAX per page. Each is returned with its colour, size and weight. */
const textBoxes = (MAX) => {
  const rows = [];
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  let n;
  while ((n = tw.nextNode())) {
    const el = n.parentElement;
    if (!el || seen.has(el) || !n.nodeValue.trim() || n.nodeValue.trim().length < 3) continue;
    if (el.closest('[aria-hidden="true"], .sr-only, script, style, template, noscript, .mobile-menu, svg, canvas, [hidden], details:not([open]) > :not(summary)')) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0 || cs.color.endsWith(', 0)')) continue;
    // 2026-11-28: a visually hidden heading (a 1px clipped box, the .proof's .cl-h) paints nothing; its text range still
    // measures full width, so a shift in the sample (La Carte's kicker) picked it on /ar/ and read the band behind it
    const eb = el.getBoundingClientRect(); if (eb.width <= 1 || eb.height <= 1) continue;
    // the text's own box, not its element's (a card's padding is not text)
    const rg = document.createRange();
    rg.selectNodeContents(n);
    const r = rg.getBoundingClientRect();
    if (r.width < 24 || r.height < 8) continue;
    seen.add(el);
    el.setAttribute('data-dc', String(rows.length));
    rows.push({ i: rows.length, top: r.top + scrollY, h: r.height, color: cs.color, size: parseFloat(cs.fontSize), weight: +cs.fontWeight, label: (el.className || el.tagName).toString().split(' ')[0] + ': ' + n.nodeValue.trim().slice(0, 28) });
  }
  const step = Math.max(1, Math.floor(rows.length / MAX));
  return rows.filter((_, i) => i % step === 0).slice(0, MAX);
};

/* the :hover rules outside (hover: hover), read from every readable sheet */
const hoverRules = () => {
  const bad = [];
  const gated = (rule) => {
    for (let p = rule.parentRule; p; p = p.parentRule) if (p.media && /hover:\s*hover/.test(p.media.mediaText)) return true;
    return false;
  };
  const walk = (rules, sheet) => {
    for (const r of rules) {
      if (r.cssRules && !r.selectorText) walk(r.cssRules, sheet);
      else if (r.selectorText && /:hover/.test(r.selectorText) && !gated(r)) bad.push(r.selectorText.split(',').filter((s) => /:hover/.test(s))[0].trim().slice(0, 70));
      if (r.cssRules && r.selectorText) walk(r.cssRules, sheet);
    }
  };
  for (const sh of document.styleSheets) { try { walk(sh.cssRules, sh); } catch { /* cross-origin */ } }
  return [...new Set(bad)];
};

/* one visible link label, more than one destination */
const labelDestinations = () => {
  const m = new Map();
  for (const a of document.querySelectorAll('a[href]')) {
    if (a.closest('[aria-hidden="true"], .sr-only, template, [hidden], .mobile-menu')) continue;
    const r = a.getBoundingClientRect(), cs = getComputedStyle(a);
    if (!r.width || !r.height || cs.visibility === 'hidden' || cs.display === 'none') continue;
    const label = [...a.childNodes].filter((c) => !(c.nodeType === 1 && c.classList.contains('sr-only'))).map((c) => c.textContent).join('').replace(/\s+/g, ' ').trim().toLowerCase();
    if (label.length < 2 || /^[↗→←·•|]/.test(label)) continue;
    const u = new URL(a.href); u.search = '';
    const dest = u.href.replace(/\/$/, '');
    const card = a.closest('article');
    (m.get(label) || m.set(label, new Map()).get(label)).set(dest.replace(location.origin, ''), card);
  }
  // one label in a row of cards ("Voir le site" on each client's card) names its card by position; the same label twice in one place does not
  return [...m].filter(([, s]) => s.size > 1 && ![...s.values()].every((c, i, all) => c && all.indexOf(c) === i)).map(([l, s]) => [l, new Set(s.keys())]).map(([l, s]) => `"${l.slice(0, 30)}" → ${[...s].join(' | ')}`);
};

/* the share of the screen the fixed and sticky boxes hold, on a 24×24 grid */
const coverage = () => {
  const boxes = [];
  for (const el of document.body.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    if (cs.position !== 'fixed' && cs.position !== 'sticky') continue;
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0 || cs.pointerEvents === 'none') continue;
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8 || r.bottom <= 0 || r.top >= innerHeight) continue;
    // an element translated away (a hidden bar) reads as off screen above
    boxes.push(r);
  }
  let hit = 0;
  const N = 24;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = (i + 0.5) * innerWidth / N, y = (j + 0.5) * innerHeight / N;
    if (boxes.some((r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom)) hit++;
  }
  return hit / (N * N);
};

/* RTL: mono-role word space, and a "+" in front of a number in a right-to-left run */
const rtlMeasure = () => {
  const out = { spaces: [], plus: [] };
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = tw.nextNode())) {
    const el = n.parentElement;
    if (!el || el.closest('script, style, template, noscript, [aria-hidden="true"], .sr-only')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const t = n.nodeValue;
    if (/mono/i.test(cs.fontFamily) && /[؀-ۿ]/.test(t)) {
      const at = t.search(/[؀-ۿ] [؀-ۿ]/);
      if (at >= 0) {
        const rg = document.createRange(); rg.setStart(n, at + 1); rg.setEnd(n, at + 2);
        const w = rg.getBoundingClientRect().width / parseFloat(cs.fontSize) + parseFloat(cs.wordSpacing || 0) / parseFloat(cs.fontSize);
        if (w > 0.3) out.spaces.push(`${(el.className || el.tagName).toString().split(' ')[0]} ${w.toFixed(2)}em`);
      }
    }
    // a "+" that leads a number, in an element whose direction is rtl and that does not isolate it
    if (cs.direction === 'rtl' && /(^|\s)\+\s?\d/.test(t) && !/isolate|embed|bidi-override/.test(cs.unicodeBidi) && !el.closest('[dir="ltr"]')) {
      const m = /(^|\s)(\+\s?\d[\d\s.,]*)/.exec(t);
      out.plus.push(`${(el.className || el.tagName).toString().split(' ')[0]} "${m[2].trim().slice(0, 14)}"`);
    }
  }
  return out;
};

/* WCAG contrast of two [r,g,b] */
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const rgbOf = (s) => (/rgba?\(([^)]+)\)/.exec(s) || [])[1]?.split(',').slice(0, 3).map(Number);

/* alpha connected components of a WebP (4-connected, alpha > 24, at least MIN px) */
async function components(file, MIN = 24) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const on = (i) => data[i * 4 + 3] > 24;
  const seen = new Uint8Array(W * H);
  const comps = [];
  const stack = [];
  for (let s = 0; s < W * H; s++) {
    if (seen[s] || !on(s)) continue;
    let area = 0;
    stack.push(s); seen[s] = 1;
    while (stack.length) {
      const i = stack.pop(); area++;
      const x = i % W, y = (i / W) | 0;
      if (x > 0 && !seen[i - 1] && on(i - 1)) { seen[i - 1] = 1; stack.push(i - 1); }
      if (x < W - 1 && !seen[i + 1] && on(i + 1)) { seen[i + 1] = 1; stack.push(i + 1); }
      if (y > 0 && !seen[i - W] && on(i - W)) { seen[i - W] = 1; stack.push(i - W); }
      if (y < H - 1 && !seen[i + W] && on(i + W)) { seen[i + W] = 1; stack.push(i + W); }
    }
    if (area >= MIN) comps.push(area);
  }
  return comps;
}

const fails = [];
const above = [];
const srv = await serve(undefined, { fallback404: true });
const br = await launch();
console.log(`design-check (${STRICT ? 'strict' : 'report-only: DESIGN_REPORT=1'})`);


/* ---- scale: font sizes written off the type scale, per sheet (2026-11-26; spec
   https://claude.ai/artifact/BrvX62HC49TTPheF3Yiwhw). A font-size, or the size in a font shorthand, is on the scale
   when it is var(--fs-*), inherit/0/1em/100% (relative to an on-scale parent), or a clamp() whose min and max are
   rem endpoints of the scale, or a bare rem step of it. Measured 2026-11-26 before the roll-out: lanterne 137, Studio 691, home 253; Studio 423 after PR #28, 92 on 2026-11-27 (aliases snapped), then 0 the same day (headings by eye, art tier --fs-art-* for the watermark glyphs); home 253 -> 6 (only the old hero, which the menu replaces); Le comptoir 0. ---- */
const SCALE_REM = new Set([0.75, 0.875, 1, 1.25, 1.5, 1.75, 2.375, 2.5, 3.5, 4.25, 7, 8]);
const SCALE_CEIL = { 'hub/css/lanterne.css': 0, 'hub/style.css': 0, 'hub/css/studio.css': 0, 'hub/css/monde.css': 0, 'hub/css/manuel.css': 0, 'hub/css/web3-labs.css': 0, 'assets/styles.css': 0, 'comptoir/comptoir.css': 0, 'carte/carte.css': 0, 'assets/menu/menu.css': 0 }   // menu.css: 0 since 2026-11-27 (the two label sizes snapped to the scale's clamp); added the same day at its measured 9 (the menu thread's sheet: 10-14px labels, 40-130px display and art sizes); home 6 -> 0 once the old hero left;
const SIZE_RE = String.raw`(?:var\(--[\w-]+\)|clamp\([^()]*(?:\([^()]*\)[^()]*)*\)|calc\([^()]*(?:\([^()]*\)[^()]*)*\)|[\d.]+(?:px|rem|em|%|vw))`;
const onScale = (v) => {
  v = v.trim();
  if (v.startsWith('var(--fs-') || ['inherit', '0', '1em', '100%'].includes(v)) return true;
  if (/^[\d.]+rem$/.test(v)) return SCALE_REM.has(parseFloat(v));   /* a bare step of the scale, 1.75rem (added 2026-11-27) */
  const m = /^clamp\(\s*([\d.]+)rem\s*,(?:[^(),]|\([^()]*\))+,\s*([\d.]+)rem\s*\)$/.exec(v);
  return !!(m && SCALE_REM.has(+m[1]) && SCALE_REM.has(+m[2]));
};
/* a sheet's own size alias (the Studio's --t-small, --t-label…) counts as on the scale when every definition of it in that
   sheet, at every breakpoint and language, is on the scale (added 2026-11-27 with the aliases' definitions snapped) */
const aliasesOnScale = (css) => {
  const defs = {};
  for (const m of css.matchAll(new RegExp(`(--(?:t-[\\w-]+|k-size))\\s*:\\s*(${SIZE_RE}|min\\([^;}]*\\))`, 'g'))) (defs[m[1]] = defs[m[1]] || []).push(m[2]);
  /* a kit size hook (--k-size, 2026-11-30) counts like a --t-* alias; an alias may point at another on-scale alias */
  const good = new Set(Object.entries(defs).filter(([, vs]) => vs.every(onScale)).map(([k]) => k));
  for (const [k, vs] of Object.entries(defs)) if (vs.every((v) => onScale(v) || good.has((/^var\((--t-[\w-]+)\)$/.exec(v.trim()) || [])[1]))) good.add(k);
  return good;
};
/* the theme contract's display sizes (--h1-fs, --h1-fs-wide in assets/themes.css) count like a sheet's alias when every
   theme defines them on the scale (added 2026-11-27 with the offer band's h1) */
const themeOnScale = (() => {
  const defs = {};
  for (const m of readFileSync(join(ROOT, 'assets/themes.css'), 'utf8').matchAll(new RegExp(`(--h1-fs[\\w-]*)\\s*:\\s*(${SIZE_RE})`, 'g'))) (defs[m[1]] = defs[m[1]] || []).push(m[2]);
  return new Set(Object.entries(defs).filter(([, vs]) => vs.every(onScale)).map(([k]) => k));
})();
const offScale = (css, aliasCss = css) => {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  /* the visitor's text-size steps (html[data-text], styles.css, 2026-11-28) scale the root, the scale itself: not a size on it */
  css = css.replace(/html\[data-text="\d"\]\{font-size:[^}]*\}/g, '');
  const ok = aliasesOnScale(aliasCss === css ? css : aliasCss.replace(/\/\*[\s\S]*?\*\//g, '')), on = (v) => onScale(v) || ok.has((/^var\((--(?:t-[\w-]+|k-size))\)$/.exec(v.trim()) || [])[1]) || themeOnScale.has((/^var\((--h1-fs[\w-]*)\)$/.exec(v.trim()) || [])[1]);
  const off = [];
  for (const m of css.matchAll(new RegExp(`font-size\\s*:\\s*(${SIZE_RE})`, 'g'))) if (!on(m[1])) off.push(m[1]);
  for (const m of css.matchAll(new RegExp(`(?<![-\\w])font\\s*:\\s*(?:(?:italic|normal|[1-9]00|bold|small-caps)\\s+)*(${SIZE_RE})(?:\\s*/|\\s+['"\\w])`, 'g'))) if (!on(m[1])) off.push(m[1]);
  return off;
};
for (const [sheet, ceil] of Object.entries(SCALE_CEIL)) {
  /* a piece of the Studio's sheet (scripts/lib/studio-sheets.mjs) reads its size aliases from style.css, which loads first, and its own */
  const own = readFileSync(join(ROOT, sheet), 'utf8');
  const off = offScale(own, /^hub\/css\/(?:studio|monde|manuel|web3-labs)\.css$/.test(sheet) ? readFileSync(join(ROOT, 'hub/style.css'), 'utf8') + '\n' + own : own);
  if (off.length > ceil) fails.push(`scale: ${sheet} writes ${off.length} font sizes off the type scale (ceiling ${ceil}): ${[...new Set(off)].slice(0, 8).join(', ')}`);
  else if (off.length) above.push(`scale: ${sheet} ${off.length} off-scale sizes (target 0)`);
  else console.log(`  ✓ scale: ${sheet} on the type scale`);
}

/* ---- the style system's ratchet (2026-11-28): colours come from assets/tokens.css, and
   @media uses only its seven widths (360 420 600 720 960 1100 1500, or 359 419 599 719 959 1099 1499 in
   max-width form, or the gap-free x.98 form of those; 420 added 2026-11-30). Only widths
   count; a height query (phones held sideways) is another axis. Each sheet on the system is held at its count of hex literals written
   outside the @tokens block and of other breakpoint widths. A count can only go down:
   lower the ceiling when you clear some, never raise it. ---- */
const SYS_WIDTHS = new Set([360, 420, 600, 720, 960, 1100, 1500, 359, 419, 599, 719, 959, 1099, 1499]);   // 1500 added 2026-11-30: the wide-screen step (navbar round two's bar pictures and kana)
const sysWidth = (w) => SYS_WIDTHS.has(w) || (Math.abs((w % 1) - 0.98) < 1e-6 && SYS_WIDTHS.has(Math.floor(w)));
const SYS_CEIL = {   // [hex, breakpoints], measured 2026-11-28; 2026-11-30: breakpoints re-measured once the gate read x.98 as its width, skipped heights and took 420, and the Studio's phone tweaks snapped (93 -> 7) when the tokens landed; 2026-11-29: the Studio sheet's colours all moved onto the palette (0), mask and print hex stopped counting, and the rest re-measured on the merged trunk (the Lanterne gained one in the trunk's own work); 2026-11-29 (PR #59 merged on #60): Le comptoir 2 -> 3, the WhatsApp seal's brand green #25D366 (no palette token; its three #fff now --nl-white)
  'hub/style.css': [0, 5], 'hub/css/studio.css': [0, 0], 'hub/css/monde.css': [0, 2], 'hub/css/manuel.css': [0, 1], 'hub/css/web3-labs.css': [0, 0],   /* 2026-11-30: the Studio's sheet cut in five (scripts/lib/studio-sheets.mjs): its 7 shared out, 8 now because one 1200 query holds rules of both the shell and Le monde's piece, so it is written in each */
  'assets/styles.css': [3, 12],   /* 2026-11-30: 1500 joined the system (the wide-screen step), so 1500 and 1499 stop counting: 15 -> 12 (374, navbar round two's phone tab labels, still counts) */
  'comptoir/comptoir.css': [3, 0],
  'assets/menu/menu.css': [2, 0], 'hub/css/lanterne.css': [45, 2], 'hub/css/carte.css': [6, 4], 'hub/css/episode.css': [12, 0], 'hub/css/season.css': [0, 0],
};
for (const [sheet, [hexCeil, bpCeil]] of Object.entries(SYS_CEIL)) {
  const css = readFileSync(join(ROOT, sheet), 'utf8').replace(/\/\* @tokens begin[\s\S]*?\/\* @tokens end \*\//, '').replace(/\/\*[\s\S]*?\*\//g, '');
  /* hex that isn't a design colour doesn't count (2026-11-29): a mask's colours are only alpha, and
     @media print rules ink black on paper */
  const dropPrint = (t) => { let o = '', i = 0, m; const re = /@media\s+print\s*\{/g; while ((m = re.exec(t))) { o += t.slice(i, m.index); let d = 1, j = re.lastIndex; while (j < t.length && d) { if (t[j] === '{') d++; else if (t[j] === '}') d--; j++; } i = re.lastIndex = j; } return o + t.slice(i); };
  const colourCss = dropPrint(css).replace(/(?:-webkit-)?mask(?:-image)?\s*:[^;}]*/g, '');
  const hex = (colourCss.match(/#[0-9A-Fa-f]{3,8}\b/g) || []).length;
  const bps = [...css.matchAll(/@media[^{]*/g)].flatMap((m) => [...m[0].matchAll(/width\s*[:<>=]+\s*(\d+(?:\.\d+)?)px/g)].map((x) => +x[1])).filter((w) => !sysWidth(w));
  if (hex > hexCeil) fails.push(`tokens: ${sheet} writes ${hex} hex colours outside the token block (ceiling ${hexCeil}); use a var(--nl-*) from assets/tokens.css`);
  if (bps.length > bpCeil) fails.push(`breakpoints: ${sheet} uses ${bps.length} widths off the five (ceiling ${bpCeil}): ${[...new Set(bps)].slice(0, 8).join(', ')}`);
  if (hex < hexCeil || bps.length < bpCeil) above.push(`ratchet: ${sheet} is at ${hex} hex / ${bps.length} breakpoints; lower SYS_CEIL to that`);
  else console.log(`  ✓ system: ${sheet} ${hex} hex, ${bps.length} off-list breakpoints (held)`);
}

/* ---- corners and drops (2026-11-30): a hard drop shadow's offsets come from --drop-2..10 and a
   corner from --rad-0..3/pill in assets/tokens.css. Each sheet is held at its count of px written by
   hand in a hard drop's two offsets (inset rings and soft blurs don't count) and in border radii (50%
   circles and 0 don't count). A count can only go down, like the colours above. ---- */
const SHAPE_CEIL = {   // [drop px, radius px], measured 2026-11-30 when the drops and corners moved onto tokens
  'hub/style.css': [2, 2], 'hub/css/studio.css': [0, 12], 'hub/css/monde.css': [0, 0], 'hub/css/manuel.css': [0, 3], 'hub/css/web3-labs.css': [0, 0],   /* 2026-11-30: the Studio's [2, 17] shared out by the split */
  'assets/styles.css': [1, 9], 'comptoir/comptoir.css': [0, 1],
  'assets/menu/menu.css': [10, 2], 'hub/css/lanterne.css': [39, 6], 'hub/css/carte.css': [14, 7], 'hub/css/episode.css': [0, 16], 'hub/css/season.css': [0, 0],
};
for (const [sheet, [dropCeil, radCeil]] of Object.entries(SHAPE_CEIL)) {
  const css = readFileSync(join(ROOT, sheet), 'utf8').replace(/\/\* @tokens begin[\s\S]*?\/\* @tokens end \*\//, '').replace(/\/\*[\s\S]*?\*\//g, '');
  let drops = 0;
  for (const [, v] of css.matchAll(/(?<![-\w])box-shadow\s*:\s*([^;}]+)/g)) {
    for (const part of v.split(/,(?![^(]*\))/)) {
      if (part.includes('inset')) continue;
      const m = part.match(/^\s*(\S+|calc\([^)]*\)\))\s+(\S+)\s+0\s/);
      if (m) drops += ((m[1] + ' ' + m[2]).match(/(?<![\w.-])-?\d+(?:\.\d+)?px/g) || []).length;
    }
  }
  const rad = [...css.matchAll(/(?<![-\w])border(?:-[a-z]+)*-radius\s*:\s*([^;}]+)/g)].reduce((n, [, v]) => n + (v.match(/(?<![\w.])\d+(?:\.\d+)?px/g) || []).length, 0);
  if (drops > dropCeil) fails.push(`shape: ${sheet} writes ${drops} drop-shadow offsets by hand (ceiling ${dropCeil}); use var(--drop-N) from assets/tokens.css`);
  if (rad > radCeil) fails.push(`shape: ${sheet} writes ${rad} corner radii in px (ceiling ${radCeil}); use var(--rad-N)`);
  if (drops < dropCeil || rad < radCeil) above.push(`ratchet: ${sheet} is at ${drops} drop px / ${rad} radius px; lower SHAPE_CEIL to that`);
  else console.log(`  ✓ shape: ${sheet} ${drops} drop px, ${rad} radius px (held)`);
}

/* ---- type, space, button, cards, gutter, paint, labels, hover ---- */
const hoverSeen = new Set();
let paintBoxes = 0, paintBad = [];
for (const path of PAGES) {
  for (const [w, h] of VIEWS) {
    const ctx = await br.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    await p.goto(srv.base + path, { waitUntil: 'networkidle' }).catch(() => {});
    await introDone(p);
    await p.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 25)); } window.scrollTo(0, 0); });
    await p.waitForTimeout(300);
    const m = await p.evaluate(measure);
    const tag = `${path} @${w}`;
    const ceil = { ...TARGET, ...(CEIL[tag] || {}) };
    const bad = (msg) => fails.push(`${tag} ${msg}`);
    const note = (what, got, target) => { if (got > target) above.push(`${tag} ${what}: ${got}, target ${target}`); };
    const nOff = Object.keys(m.offSizes).length;
    const ratioH = m.hs && m.h2s ? +(m.hs / m.h2s).toFixed(2) : null;
    const nBtn = Object.keys(m.btn).length;
    const pads = Object.keys(m.cardPads);
    const nOffSpace = Object.keys(m.offSpace).length;
    const spread = w >= 1000 ? Math.max(0, ...Object.values(m.cols).map((list) => { const xs = list.map((l) => l.x1); return Math.max(...xs) - Math.min(...xs); })) : 0;
    console.log(`${tag.padEnd(22)} h1/h2 ${ratioH ?? '-'}  off-scale sizes ${nOff}  off-set spaces ${nOffSpace}  btn geometries ${nBtn}  card paddings ${pads.length} [${pads.join(',')}]  gutter spread ${spread}px`);
    if (nOff > ceil.type) bad(`type: ${Object.entries(m.offSizes).map(([k, v]) => `${k}×${v}`).slice(0, 8).join('; ')}`);
    note('type', nOff, TARGET.type);
    if (ratioH !== null && ratioH < (w >= 1000 ? 1.5 : 1.25)) bad(`h1: .offer-h ${m.hs}px ÷ h2.sec ${m.h2s}px = ${ratioH}`);
    if (m.titles.length > ceil.titles) bad(`titles at or above the section heading: ${m.titles.slice(0, 6).join('; ')}`);
    if (nOffSpace > ceil.space) bad(`space: ${nOffSpace} off-set (ceiling ${ceil.space}): ${Object.entries(m.offSpace).map(([k, v]) => `${k}×${v}`).slice(0, 8).join('; ')}`);
    note('space', nOffSpace, TARGET.space);
    if (nBtn > ceil.btn) bad(`button: ${nBtn} geometries (ceiling ${ceil.btn}): ${Object.keys(m.btn).join(' | ')}`);
    note('button geometries', nBtn, TARGET.btn);
    if (pads.length > ceil.cards) bad(`cards: ${pads.length} paddings (ceiling ${ceil.cards}): ${pads.map((k) => `${k}px (${[...new Set(m.cardPads[k])].slice(0, 3).join(',')})`).join('; ')}`);
    note('card paddings', pads.length, TARGET.cards);
    if (w >= 1000) {
      if (spread > ceil.gutter) bad(`gutter: column 2 of the section grids starts ${spread}px apart (ceiling ${ceil.gutter}px)`);
      note('gutter spread (px)', spread, TARGET.gutter);
    }
    // painted contrast, at the desktop size (the phone sheet repaints the same boxes)
    if (w >= 1000) {
      const rows = await p.evaluate(textBoxes, 50);
      for (const r of rows) {
        await p.evaluate((i) => window.scrollTo(0, Math.max(0, +document.querySelector(`[data-dc="${i}"]`).getBoundingClientRect().top + scrollY - innerHeight / 2)), r.i);
        await p.waitForTimeout(30);
        const box = await p.evaluate((i) => { const e = document.querySelector(`[data-dc="${i}"]`); const rg = document.createRange(); rg.selectNodeContents([...e.childNodes].find((c) => c.nodeType === 3 && c.nodeValue.trim().length > 2)); const b = rg.getBoundingClientRect(); const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); const seen = !!hit && (e === hit || e.contains(hit) || hit.contains(e)); const col = getComputedStyle(e).color; e.__col = e.style.color; e.style.setProperty('color', 'transparent', 'important'); e.style.setProperty('text-shadow', 'none', 'important'); e.style.setProperty('-webkit-text-fill-color', 'transparent', 'important'); return { x: b.left, y: b.top, w: b.width, h: b.height, seen, col }; }, r.i);
        let ok = box.seen && box.w > 8 && box.h > 6 && box.y >= 0 && box.y + box.h <= h && box.x >= 0 && box.x + box.w <= w;
        let png;
        if (ok) png = await p.screenshot({ clip: { x: Math.floor(box.x), y: Math.floor(box.y), width: Math.ceil(box.w), height: Math.ceil(box.h) } }).catch(() => null);
        await p.evaluate((i) => { const e = document.querySelector(`[data-dc="${i}"]`); e.style.removeProperty('color'); e.style.removeProperty('text-shadow'); e.style.removeProperty('-webkit-text-fill-color'); if (e.__col) e.style.color = e.__col; }, r.i);
        if (!png) continue;
        const fg = rgbOf(box.col || r.color);   // the colour as it is at the screenshot: a scroll-driven state (the case stack's index) has moved since the list was made
        if (!fg) continue;
        const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
        const cs = [];
        for (let i = 0; i < info.width * info.height; i++) cs.push(ratio(fg, [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]]));
        cs.sort((a, b) => a - b);
        const p20 = cs[Math.floor(cs.length * 0.2)];
        paintBoxes++;
        if (p20 < 3) paintBad.push(`${tag} ${r.label} painted ${p20.toFixed(1)}:1`);
      }
      await p.evaluate(() => window.scrollTo(0, 0));
      // labels
      const lab = await p.evaluate(labelDestinations);
      if (lab.length > LIMITS.labels) bad(`labels: ${lab.length} labels with two destinations (ceiling ${LIMITS.labels}): ${lab.slice(0, 4).join('; ')}`);
      else if (lab.length) lab.forEach((l) => above.push(`${tag} label with two destinations: ${l}`));
      // hover rules, once per stylesheet set
      for (const sel of await p.evaluate(hoverRules)) hoverSeen.add(sel);
    }
    await ctx.close();
  }
}
if (paintBad.length > LIMITS.paint) fails.push(`paint: ${paintBad.length} text boxes read under 3:1 as painted (ceiling ${LIMITS.paint}): ${paintBad.slice(0, 5).join('; ')}`);
else paintBad.forEach((m) => above.push('paint ' + m));
console.log(`paint: ${paintBoxes} text boxes repainted without their glyphs, ${paintBad.length} under 3:1`);
if (hoverSeen.size > LIMITS.hover) fails.push(`hover: ${hoverSeen.size} :hover selectors outside @media (hover: hover) (ceiling ${LIMITS.hover}): ${[...hoverSeen].slice(0, 6).join('; ')}`);
else [...hoverSeen].forEach((s) => above.push(`hover rule outside (hover: hover): ${s}`));
console.log(`hover: ${hoverSeen.size} :hover selectors outside @media (hover: hover)`);

/* ---- the fixed + sticky cover on a phone, at scroll stops through each page ---- */
{
  for (const [w, h] of [[390, 844], [360, 780], [844, 390], [640, 400]]) {
    let worst = 0, where = '';
    for (const path of ['/', '/tarifs/']) {
      const ctx = await br.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', hasTouch: true, isMobile: w < 700 });
      const p = await ctx.newPage();
      await p.goto(srv.base + path, { waitUntil: 'networkidle' }).catch(() => {});
      await introDone(p);
      const total = await p.evaluate(() => document.documentElement.scrollHeight);
      const stops = [];
      for (let y = 0; y < total; y += Math.round(h * 0.6)) stops.push(y);
      for (const sel of ['#pricing', '#estimator', '#estimate', '#est']) stops.push(await p.evaluate((s) => { const e = document.querySelector(s); return e ? e.getBoundingClientRect().top + scrollY : -1; }, sel));
      for (const y of stops.filter((y) => y >= 0)) {
        await p.evaluate((y) => window.scrollTo(0, y), y);
        await p.waitForTimeout(80);
        const c = await p.evaluate(coverage);
        if (c > worst) { worst = c; where = `${path} y${Math.round(y)}`; }
      }
      await ctx.close();
    }
    const key = `${w}x${h}`;
    console.log(`cover ${key}: ${(worst * 100).toFixed(0)}% (${where})`);
    if (worst > COVER_CEIL[key] + 0.005) fails.push(`cover: the fixed + sticky chrome covers ${(worst * 100).toFixed(0)}% of ${key} at ${where} (ceiling ${(COVER_CEIL[key] * 100).toFixed(0)}%)`);
    else if (worst > LIMITS.cover + 0.005) above.push(`cover ${key}: ${(worst * 100).toFixed(0)}% at ${where}, target ${(LIMITS.cover * 100).toFixed(0)}%`);
  }
}

/* ---- the offer band fits the screen on every common phone width ----
   2026-11-27: the hero and its plate left the home (the game menu is its first screen); this was the plate's
   check (.plate = .plate-wrap). The band that keeps the offer is held the same way: its h1 and its two
   buttons inside the screen, in three languages (the Arabic accent phrase does not wrap). */
for (const path of ['/', '/en/', '/ar/']) {
  for (const w of [320, 360, 375, 390, 414]) {
    const ctx = await br.newContext({ viewport: { width: w, height: 800 }, reducedMotion: 'reduce', isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    await p.goto(srv.base + path, { waitUntil: 'load' }).catch(() => {});
    await introDone(p);
    await p.waitForTimeout(250);
    const r = await p.evaluate(() => { const els = [...document.querySelectorAll('.offer-h, .offer-h em, .offer-cta .btn')]; if (els.length < 4) return null; const vw = document.documentElement.clientWidth; return els.map((e) => { const a = e.getBoundingClientRect(); return { k: e.className || e.tagName.toLowerCase(), left: Math.round(a.left), right: Math.round(a.right), vw }; }).filter((x) => x.left < 0 || x.right > x.vw); });
    if (!r) fails.push(`offer ${path} @${w}: no .offer-h with its accent and two .offer-cta buttons`);
    else for (const x of r) fails.push(`offer ${path} @${w}: ${x.k} spans ${x.left} to ${x.right} of ${x.vw}`);
    await ctx.close();
  }
}
console.log('offer: the h1 and its two buttons inside the screen, fr/en/ar at 320 to 414');

/* ---- Arabic: mono word spaces, system faces, a leading "+" ---- */
{
  for (const path of ['/ar/', '/ar/tarifs/', '/404.html?lang=ar']) {
    const ctx = await br.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    await p.goto(srv.base + path, { waitUntil: 'networkidle' }).catch(() => {});
    await introDone(p);
    await p.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 25)); } window.scrollTo(0, 0); });
    await p.waitForTimeout(300);
    const r = await p.evaluate(rtlMeasure);
    // system faces, by the browser itself: the faces each text-bearing element is painted in
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
    const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: 'body *' });
    const sys = new Map();
    for (const nodeId of nodeIds) {
      try {
        const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
        for (const f of fonts) if (!f.isCustomFont) sys.set(f.familyName, (sys.get(f.familyName) || 0) + f.glyphCount);
      } catch { /* a node that is gone */ }
    }
    const nSys = [...sys.values()].reduce((a, b) => a + b, 0);
    console.log(`rtl ${path.padEnd(18)} mono word spaces over 0.3em ${r.spaces.length}  system-face glyphs ${nSys}${sys.size ? ' (' + [...sys].map(([k, v]) => `${k} ${v}`).join(', ') + ')' : ''}  leading "+" ${r.plus.length}`);
    if (r.spaces.length) fails.push(`rtl ${path}: mono word space over 0.3em: ${r.spaces.slice(0, 4).join('; ')}`);
    if (nSys > (RTL_SYS[path] || 0)) fails.push(`rtl ${path}: ${nSys} glyphs in a system face (ceiling ${RTL_SYS[path] || 0}): ${[...sys].map(([k, v]) => `${k} ${v}`).join(', ')}`);
    else if (nSys) above.push(`rtl ${path}: ${nSys} glyphs in a system face (${[...sys.keys()].join(', ')}), target 0`);
    if (r.plus.length) fails.push(`rtl ${path}: a "+" leads a number in a right-to-left run (it renders after it): ${r.plus.slice(0, 4).join('; ')}`);
    await ctx.close();
  }
}

/* ---- the phone and the tablet (2026-11-14: the home was 13,460px at 390 and a stretched phone at 768) ----
   (a) the offer's buttons stay in their own column and never run into the h1 at 960 to 1440, in every language
   (2026-11-27: it was the hero's buttons against the plate's column, where the French pair ran over from 1100
   to 1250 on an iPad in landscape; the hero and the plate left the home); (b) the home's height, fr, fonts loaded, held at what was
   measured plus 5%: phone 390 and tablet 768 (a ceiling to lower, never to raise); (c) no sideways scroll at
   the tablet widths; (d) the fixed + sticky chrome at most 25% of a 390x664 phone with the estimator open */
const HOME_H = { 390: 19917, 768: 15535 };   // 2026-12-18 (owner's choice): owner's home picks (open FAQ cards, services bento, logos, contact card) + HUD bar: measured 19,877 and 15,495 after the 7aqpy0 merge, + 40px. Before: 14,698 / 13,820
// (was:) const HOME_H = { 390: 14698, 768: 13820 };   // 2026-12-07 (owner's choice): 768 for the case stack's scroll runway (its nine cases pinned for 340svh): measured 13,778, + 40px. Before: 12,327
// (was:) const HOME_H = { 390: 14698, 768: 12327 };   // 2026-12-06 (owner's choice): the new home hero (title card, terminal, letter) and the dawn prologue under it: measured 14,658 and 12,287, + 40px. Before: 14,146 / 11,689
// (was:) 2026-11-30: 768 + 7px, the rewritten premise copy (owner's voice) and navbar round two; 2026-11-29: + the Tr4velerz shop window under the portals (owner pick, store survey round 2; stacked on phones like the gates): measured 14,106 and 11,642, + 40px. Before: 13,600 / 11,290
// (was:) 2026-11-29: measured 13,556 and 11,246 (+44px) with the dock cast in the page flow under 960 (review) and the tablet hero; before: 13,370 / 11,221
// (was 10,899 / 10,193: measured 10,859 and 10,153 once the game menu left for the Studio and the offer became the hero, + 40px)
// (was 11,102 / 10,609: 11,062 and 10,569 after the restyle merged with the portals follow-up #44, + 40px; the height reads ±16px between runs)
{
  for (const path of ['/', '/en/', '/ar/']) {
    for (let w = 960; w <= 1440; w += 40) {
      const ctx = await br.newContext({ viewport: { width: w, height: 834 }, reducedMotion: 'reduce', isMobile: true, hasTouch: true });
      const p = await ctx.newPage();
      await p.goto(srv.base + path, { waitUntil: 'load' }).catch(() => {});
      await introDone(p);
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(200);
      const hit = await p.evaluate(() => {
        const body = document.querySelector('.offer-body'), h1 = document.querySelector('.offer-h'); if (!body || !h1) return 'no .offer-body / .offer-h';
        const c = body.getBoundingClientRect(), b = h1.getBoundingClientRect();
        const btns = [...document.querySelectorAll('.offer-cta .btn')]; if (btns.length !== 2) return `${btns.length} buttons`;
        for (const e of btns) { const r = e.getBoundingClientRect(); if (r.left < c.left - 1 || r.right > c.right + 1 || (r.left < b.right && b.left < r.right && r.top < b.bottom && b.top < r.bottom)) return (e.textContent || '').trim().slice(0, 30); }
        return '';
      });
      if (hit) fails.push(`offer ${path} @${w}: the button "${hit}" leaves its column or runs into the h1`);
      await ctx.close();
    }
  }
  console.log('offer: the buttons in their column, clear of the h1, 960 to 1440, fr/en/ar');
  for (const [w, h, key] of [[390, 664, 390], [768, 1024, 768]]) {
    const ctx = await br.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    await p.goto(srv.base + '/', { waitUntil: 'networkidle' }).catch(() => {});
    await introDone(p);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    console.log(`height @${w}: ${H}px (ceiling ${HOME_H[key]})`);
    if (H > HOME_H[key]) fails.push(`height @${w}: the home is ${H}px tall (ceiling ${HOME_H[key]})`);
    await ctx.close();
  }
  for (const path of ['/', '/en/', '/ar/']) {
    for (const [w, h] of [[768, 1024], [834, 1194], [1024, 768], [1194, 834]]) {
      const ctx = await br.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', isMobile: true, hasTouch: true });
      const p = await ctx.newPage();
      await p.goto(srv.base + path, { waitUntil: 'load' }).catch(() => {});
      await introDone(p);
      await p.waitForTimeout(250);
      const sw = await p.evaluate(() => document.documentElement.scrollWidth);
      if (sw > w) fails.push(`tablet ${path} @${w}: scrolls sideways (${sw}px in ${w})`);
      await ctx.close();
    }
  }
  console.log('tablet: no sideways scroll at 768, 834, 1024, 1194, fr/en/ar');
  /* 2026-11-27: every work capture arrives once its frame has been on screen at 1440 (a lazy image held fully
     clipped by the unroll was never fetched: white frames on production; app.js now asks for it on sight) */
  for (const path of ['/', '/en/', '/ar/']) {
    const ctx = await br.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage();
    await p.goto(srv.base + path, { waitUntil: 'load' }).catch(() => {});
    await introDone(p);
    const empty = [];
    /* 2026-12-07: the work is a stack of cards (assets/work-stack.js); each card's capture must arrive once it is in front */
    const n = await p.evaluate(() => document.querySelectorAll('#ws .ws-card').length);
    if (!n) empty.push('no .ws-card built');
    for (let k = 0; k < n; k++) {
      await p.evaluate((k) => document.querySelectorAll('#ws .ws-ix button')[k].click(), k);
      await p.waitForFunction((k) => { const s = document.querySelectorAll('#ws .ws-card img')[k]; return s && s.complete && s.naturalWidth > 0; }, k, { timeout: 5000 }).catch(() => empty.push('card ' + k));
    }
    if (empty.length) fails.push(`captures ${path} @1440: ${empty.join(', ')} still empty after being on screen`);
    await ctx.close();
  }
  console.log('captures: every work frame has its image after being on screen at 1440, fr/en/ar');
  {
    const ctx = await br.newContext({ viewport: { width: 390, height: 664 }, reducedMotion: 'reduce', isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    await p.goto(srv.base + '/', { waitUntil: 'networkidle' }).catch(() => {});
    await introDone(p);
    await p.evaluate(() => { document.querySelector('.price-est').open = true; });
    const top = await p.evaluate(() => document.querySelector('.price-est').getBoundingClientRect().top + scrollY);
    const hh = await p.evaluate(() => document.querySelector('.price-est').offsetHeight);
    let worst = 0;
    for (let y = top - 60; y < top + hh; y += 160) {
      await p.evaluate((y) => window.scrollTo(0, y), y);
      await p.waitForTimeout(450);
      worst = Math.max(worst, await p.evaluate(coverage));
    }
    console.log(`cover with the estimator open, 390x664: ${(worst * 100).toFixed(0)}%`);
    if (worst > 0.25) fails.push(`cover: the chrome covers ${(worst * 100).toFixed(0)}% of 390x664 with the estimator open (ceiling 25%; it was 51%)`);
    await ctx.close();
  }
}

/* ---- the hub's art: no debris beside the figure ---- */
{
  const dir = join(ROOT, 'hub/bible/art');
  const motion = /^(?:kuro-|rig-k-|motion-)/;   // the Kūro marks (stars, steam, z's) are parts by design (the yasser-lost loop, whose question marks were too, left the bible on 2026-11-27)
  const bad = [], held = [];
  let n = 0;
  for (const f of readdirSync(dir).filter((f) => /\.webp$/.test(f))) {
    const c = await components(join(dir, f));
    n++;
    if (c.length > 1 && !motion.test(f)) {
      if (c.length > (ART_PARTS.get(f) || 1)) bad.push(`${f} (${c.length} parts: ${c.slice(0, 4).join(', ')} px)`);
      else held.push(`art ${f}: ${c.length} alpha parts (${c.slice(1, 4).join(', ')} px beside the figure), target 1`);
    }
  }
  console.log(`art: ${n} hub/bible/art files, ${bad.length} with more than one alpha component`);
  held.forEach((h) => above.push(h));
  if (bad.length) fails.push(`art: more than one alpha connected component (sprite debris): ${bad.join('; ')}`);
}

await br.close();
srv.close();
console.log(`\n${fails.length ? 'FAIL' : 'clean'}: ${fails.length}`);
for (const f of fails) console.log('  ✗ ' + f);
console.log(`above target, held at ${CEIL_DATE} (a ratchet: it may fall, never rise): ${above.length}`);
for (const a of above) console.log('  · ' + a);
process.exit(STRICT && fails.length ? 1 : 0);
