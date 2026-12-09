#!/usr/bin/env node
/**
 * Visitor journeys across pages, checked in a browser (`npm run journeys`, live QA review of 2026-12-07).
 * Read-only: nothing is sent, ordered or paid. The counter's bag lives in a throwaway browser context, and the
 * WhatsApp hand-off is stopped after the link is built.
 *
 *   npm run journeys                          the repository, served locally
 *   BASE_URL=https://<preview>/ npm run journeys   a Vercel preview or the live site
 *
 * The checks (ported from the review's check_journeys.py, kept with its live baseline in audit/qa-2026-12-07/):
 *  1. links: every counter link (comptoir/) on an English or Arabic page carries that page's lang= (in the HTML itself)
 *  2. en / ar lesson → counter: "put it in the bag" lands on the counter in the same language and direction, one item,
 *     and still does after a reload
 *  2b. en / ar workshop catalogue (after its script runs) → the root counter in the same language (site audit B01)
 *  3. the English portfolio (/scene/?lang=en) is English in the HTML before scripts: html lang, h1, og:title. Served
 *     locally, the repository has no host rules, so it reads scene/en.html, the file the host serves at that address
 *     (middleware.js, netlify.toml); with BASE_URL, the address itself
 *  3b. the EN and AR banking lessons ship their stop picker (options, act groups) in their own language
 *  4. the mobile menu: keyboard in, Tab stays inside, Escape returns focus to its button
 *  5. EUR e-commerce estimate → the contact message → the outgoing WhatsApp draft carry the same words
 * A check named in KNOWN is a finding still open on the trunk: it is reported, and does not fail the run. The pull
 * request that fixes it takes it out of KNOWN, so it cannot come back.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { serve, launch } from './lib/serve.mjs';
import { ROOT } from './site.mjs';

const KNOWN = new Set([]);

const fails = [], known = [];
const row = (id, name, pass, observed) => {
  const k = !pass && KNOWN.has(id);
  console.log(`${pass ? '✓' : k ? '·' : '✗'} ${name}${pass ? '' : k ? ' (known, open)' : ''}  ${JSON.stringify(observed)}`);
  if (!pass) (k ? known : fails).push(name);
};
const run = async (id, name, fn) => { try { const [p, o] = await fn(); row(id, name, p, o); } catch (e) { row(id, name, false, String(e).slice(0, 300)); } };

/* 1. the counter links in the built HTML (no browser) */
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : []; });
await run('links', 'counter links carry the page language', async () => {
  const bad = [];
  let n = 0;
  for (const lang of ['en', 'ar']) for (const f of walk(join(ROOT, lang))) {
    for (const [, u] of readFileSync(f, 'utf8').matchAll(/\shref="([^"]*comptoir\/[^"]*)"/g)) {
      n++;
      const q = new URLSearchParams((u.split('?')[1] || '').split('#')[0].replace(/&amp;/g, '&'));
      if (q.get('lang') !== lang) bad.push(`${relative(ROOT, f)}: ${u}`);
    }
  }
  return [n > 0 && !bad.length, { links: n, without_lang: bad.slice(0, 6) }];
});

const own = !process.env.BASE_URL;
const srv = own ? await serve(undefined, { fallback404: true }) : null;
const BASE = (process.env.BASE_URL || srv.base).replace(/\/?$/, '/');
const b = await launch();
const ctx = (lang = 'en', js = true) => b.newContext({ locale: lang, javaScriptEnabled: js, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
const visit = async (p, path) => {
  await p.goto(new URL(path, BASE).href, { waitUntil: 'domcontentloaded', timeout: 20000 });
  // the home plays its intro on load (hub/intro.js) and the page stays inert under it: act once the overlay is gone (as vbugs does)
  await p.waitForFunction(() => !document.querySelector('.nx-intro:not([hidden])'), null, { timeout: 20000 }).catch(() => {});
  p.setDefaultTimeout(6000);
};

/* 2. lesson → counter, same language, survives a reload */
for (const lang of ['en', 'ar']) {
  await run('counter-' + lang, `${lang} lesson → same-language counter`, async () => {
    const c = await ctx(lang);
    try {
      const p = await c.newPage();
      await visit(p, `${lang}/hub/lanterne/banque.html`);
      const href = await p.locator('main a[href*="comptoir/"][href*="add="]').last().getAttribute('href');
      await p.goto(new URL(href, p.url()).href, { waitUntil: 'domcontentloaded' });
      const read = async () => {
        await p.locator('#c-sum li').first().waitFor({ state: 'attached' });
        return p.evaluate(() => ({ locale: document.documentElement.lang, direction: getComputedStyle(document.documentElement).direction, title: document.querySelector('h1').innerText, quantity: (document.querySelector('#c-bag').innerText.split('\n')[1] || '').trim(), url: location.search }));
      };
      const first = await read();
      await p.reload({ waitUntil: 'domcontentloaded' });
      const again = await read();
      const good = (g) => g.locale === lang && g.direction === (lang === 'ar' ? 'rtl' : 'ltr') && g.quantity === '1';
      return [good(first) && good(again), { first, after_reload: again }];
    } finally { await c.close(); }
  });
}

/* 2b. the workshop catalogue → counter, after hub/app.js has run (site audit 2026-12-07, B01: the script rewrote the
   built links to ../comptoir/, which under /en/hub/ and /ar/hub/ is /en/comptoir/, a 404). Every rendered "in the bag"
   link must point at the root counter with this page's lang=, and following one must fill the bag in that language. */
for (const lang of ['en', 'ar']) {
  await run('workshop-bag-' + lang, `${lang} workshop catalogue → root counter, same language`, async () => {
    const c = await ctx(lang);
    try {
      const p = await c.newPage();
      await visit(p, `${lang}/hub/#carte`);
      await p.waitForFunction(() => document.querySelectorAll('[data-shop-add]').length > 0);
      await p.waitForTimeout(300);
      const want = new URL('comptoir/', BASE).pathname;
      const links = await p.locator('[data-shop-add]').evaluateAll((es) => es.map((e) => [e.dataset.shopAdd, e.href]));
      const wrong = links.filter(([k, h]) => { const u = new URL(h); return u.pathname !== want || u.searchParams.get('lang') !== lang || u.searchParams.get('add') !== k; }).map(([k]) => k);
      const first = links.find(([k]) => k === 'logo-sig') || links[0];
      const res = await p.goto(first[1], { waitUntil: 'domcontentloaded' });
      await p.locator('#c-sum li').first().waitFor({ state: 'attached' });
      const got = await p.evaluate(() => ({ locale: document.documentElement.lang, direction: getComputedStyle(document.documentElement).direction, bag: JSON.parse(sessionStorage.getItem('comptoir-bag') || '{}').bag }));
      const ok = links.length > 0 && !wrong.length && res.status() === 200 && got.locale === lang && got.direction === (lang === 'ar' ? 'rtl' : 'ltr') && JSON.stringify(got.bag) === JSON.stringify([[first[0], 1]]);
      return [ok, { links: links.length, wrong: wrong.slice(0, 6), http: res.status(), ...got }];
    } finally { await c.close(); }
  });
}

/* 3. the English portfolio, scripts off: what a share preview and a crawler read */
await run('portfolio-locale', 'English portfolio is English in the HTML and the share preview', async () => {
  const c = await ctx('en', false);
  try {
    const p = await c.newPage();
    await visit(p, own ? 'scene/en.html?lang=en#alliance' : 'scene/?lang=en#alliance');
    const got = { lang: await p.locator('html').getAttribute('lang'), heading: await p.locator('h1').first().innerText(), share_title: (await p.locator('meta[property="og:title"]').getAttribute('content')) || '' };
    return [got.lang === 'en' && ![got.heading, got.share_title].some((x) => /réalisations/i.test(x)), got];
  } finally { await c.close(); }
});

/* 3b. the lessons' stop picker, scripts off */
for (const lang of ['en', 'ar']) {
  await run('picker-' + lang, `${lang} banking lesson picker is in its language before scripts`, async () => {
    const c = await ctx(lang, false);
    try {
      const p = await c.newPage();
      await visit(p, `${lang}/hub/lanterne/banque.html`);
      const got = await p.evaluate(() => ({ first_group: document.querySelector('[data-lt-jump] optgroup')?.label || '', first_option: document.querySelector('[data-lt-jump] option')?.textContent || '' }));
      const fr = /Acte|La porte|Débuter/;
      return [!!got.first_option && !fr.test(got.first_group) && !fr.test(got.first_option), got];
    } finally { await c.close(); }
  });
}

/* 3c. the hero's free Preview terms follow the price cards' currency (owner's policy, 2026-12-07: converted figure +
   the dinar base), and its button says what it does, open or closed */
await run('terms', 'hero terms follow the currency toggle (EUR)', async () => {
  const c = await ctx();
  try {
    const p = await c.newPage();
    await visit(p, 'en/');
    await p.evaluate(() => document.querySelector('#pricing input[name="pr-cur"][value="EUR"]').click());
    const b = p.locator('.nh-inv-b');
    const closed = (await b.innerText()).trim();
    await b.evaluate((x) => x.click());
    const got = await p.evaluate(() => ({ title: document.querySelector('.nh-ih>span').textContent, zero: document.querySelector('[data-inv-zero]').textContent, from: document.querySelector('[data-inv-from]').textContent, tier: document.querySelector('.t-range[data-tier="vitrine"] b')?.textContent || '', expanded: document.querySelector('.nh-inv-b').getAttribute('aria-expanded') }));
    got.closed = closed; got.open = (await b.innerText()).trim();
    const lo = (got.tier.match(/[\d,]+/) || [''])[0];
    return [!/invoice/i.test(got.title) && got.zero.includes('€') && got.from.includes('€' + lo) && /90,000\sDZD/.test(got.from) && got.expanded === 'true' && got.closed !== got.open, got];
  } finally { await c.close(); }
});

/* 4. the mobile menu, keyboard only */
await run('menu', 'mobile menu keyboard round-trip', async () => {
  const c = await ctx();
  try {
    const p = await c.newPage();
    await visit(p, 'en/');
    const m = p.locator('button.menu-toggle');
    await m.focus(); await m.press('Enter');
    await p.locator('#mobile-menu :focus').waitFor({ state: 'attached' });
    await p.keyboard.press('Tab');
    const trapped = await p.evaluate(() => document.querySelector('#mobile-menu').contains(document.activeElement));
    await p.keyboard.press('Escape');
    await p.locator('.menu-toggle:focus').waitFor({ state: 'attached' });
    return [trapped, { tab_kept_focus_in_menu: trapped, escape_restored_focus: true }];
  } finally { await c.close(); }
});

/* 5. the estimate's words reach the WhatsApp draft (the navigation is cancelled: nothing is sent) */
await run('quote', 'EUR e-commerce estimate → WhatsApp draft', async () => {
  const c = await ctx();
  try {
    const p = await c.newPage();
    await visit(p, 'en/');
    await p.evaluate(() => {
      const d = document.querySelector('#pricing details:has(#est-range)'); if (d) d.open = true;
      for (const [n, v] of [['pr-cur', 'EUR'], ['est-type', 'ecommerce'], ['est-pace', 'rush']]) document.querySelector(`#pricing input[name="${n}"][value="${v}"]`).click();
    });
    await p.locator('#est-cta').evaluate((a) => a.click());
    await p.waitForFunction(() => document.querySelector('#f-message').value.includes('€'));
    const out = await p.evaluate(() => {
      const a = document.querySelector('#form-wa-send');
      a.addEventListener('click', (e) => e.preventDefault(), { once: true });
      a.click();
      return { draft: document.querySelector('#f-message').value, outgoing: new URL(a.href).searchParams.get('text') };
    });
    return [(out.outgoing || '').includes(out.draft) && out.draft.includes('60 products') && out.draft.includes('Accelerated'), out];
  } finally { await c.close(); }
});

/* 6. the cookie card (Kūro's register) and the chat never overlap, desktop and phone: the launcher rides above the card,
   and the open panel stays on screen (2026-12-08: the two shared one class name, then the panel's top left the screen) */
for (const [tag, vp, mobile] of [['desktop', { width: 1440, height: 900 }, false], ['phone', { width: 390, height: 844 }, true]]) {
  await run('consent-chat-' + tag, `cookie card and chat do not overlap (${tag})`, async () => {
    const c = await b.newContext({ locale: 'fr', viewport: vp, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', bypassCSP: true });
    try {
      const p = await c.newPage();
      await visit(p, '');
      await p.addScriptTag({ path: join(ROOT, 'assets/consent.js') });
      await p.waitForFunction(() => window.numideaConsent && window.NumideaChat);
      await p.evaluate(() => window.numideaConsent.open());
      await p.waitForFunction(() => { const c = document.querySelector('.consent'), q = document.querySelector('.nc-pill'); return c && q && (!q.getClientRects().length || q.getBoundingClientRect().bottom <= c.getBoundingClientRect().top + 1); }, null, { timeout: 5000 }).catch(() => {});
      const box = (sel) => p.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length && !x.hidden); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, sel);
      const hit = (a, z) => a && z && a[0] < z[2] && z[0] < a[2] && a[1] < z[3] && z[1] < a[3];
      const card = await box('.consent'), pill = await box('.nc-pill');
      await p.evaluate(() => window.NumideaChat.open());
      await p.waitForTimeout(700);
      const panel = await box('.nc-panel');
      const ok = !!card && !!panel && !hit(card, pill) && (mobile || !hit(card, panel)) && panel[1] >= 0;
      return [ok, { card, pill, panel }];
    } finally { await c.close(); }
  });
}

await b.close();
if (srv) await srv.close();
console.log(`\n${fails.length ? '✗' : '✓'} journeys against ${own ? 'the repository' : BASE}: ${fails.length} failed${known.length ? `, ${known.length} known and open (${known.join('; ')})` : ''}`);
process.exit(fails.length ? 1 : 0);
