#!/usr/bin/env node
/**
 * The chat on every page, walked as a visitor (`npm run chat:walk [outdir]`, 2026-12). The talk route is stubbed in the
 * browser (no key, no cost): a scripted reply, then a failure, then a recovery. It checks, on a laptop and a phone:
 * the launcher is on the first screen of the home and of every public section; a question asked on the home is still
 * there on the next page and the next answer follows it; the route gets the page kind, title and screen note; a failure
 * keeps the question and its « Réessayer » recovers it; the paused route (503) offers WhatsApp; Arabic puts it on the
 * left; a game folds it to his face. With an outdir, it saves the screenshots.
 */
import { serve, launch } from './lib/serve.mjs';
import { mkdirSync } from 'node:fs';

const OUT = process.argv[2]; if (OUT) mkdirSync(OUT, { recursive: true });
const { base, close } = await serve(undefined, { fallback404: true });
const b = await launch();
const fails = [];
const ok = (c, w) => { if (!c) fails.push(w); console.log((c ? '✓ ' : '✗ ') + w); };
const PAGES = ['/', '/tarifs/', '/hub/', '/hub/lanterne/', '/hub/lanterne/marque.html', '/hub/lanterne/jeu.html', '/hub/lanterne/enquetes.html', '/hub/lanterne/kuro.html', '/hub/bible/', '/scene/', '/carte/', '/comptoir/', '/ar/', '/en/tarifs/'];   // not the 404: the chat stays off it (owner, 2026-12-05, round 33)

async function visitor(name, viewport) {
  const ctx = await b.newContext({ viewport, hasTouch: viewport.width < 640, isMobile: viewport.width < 640 });
  const plan = []; const bodies = [];
  await ctx.route('**/api/yasser', async (r) => {
    const sent = JSON.parse(r.request().postData() || '{}');
    bodies.push(sent);
    if (sent.event) return r.fulfill({ status: 204, body: '' });   // a tap reported for the logs: no reply, no step used
    const step = plan.shift() || { status: 200, line: 'Réponse de test.' };
    const out = { line: step.line, emotion: 'joy', act: 'none', kuro: 'loaf', ...(step.extra || {}) };
    // the route's streamed form (api/yasser.js, chat: true + stream: true): pieces of the line, then the whole reply
    if (step.stream && step.status === 200) return r.fulfill({ status: 200, contentType: 'application/x-ndjson; charset=utf-8', body: [step.line.slice(0, 20), step.line.slice(20)].map((d) => JSON.stringify({ d }) + '\n').join('') + JSON.stringify({ end: out }) + '\n' });
    await r.fulfill({ status: step.status, contentType: 'application/json', body: JSON.stringify(step.status === 200 ? out : { error: 'x' }) });
  });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const shot = async (n) => { if (OUT) await p.screenshot({ path: `${OUT}/${name}-${n}.png` }); };
  // the launcher: the floating face, or on a phone with the « Accès rapide » tabs, the red Contact tab that wears his face
  // (owner, 2026-12-05: the phone chat button goes in the bottom tab bar)
  // returns the selector of the launcher on screen, or '' (a function, not a string: the pages' CSP forbids eval)
  const find = () => { const v = (e) => { if (!e) return false; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 30 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && cs.visibility !== 'hidden' && cs.display !== 'none'; };
    return v(document.querySelector('.nc-pill')) ? '.nc-pill' : v(document.querySelector('[data-nc-tab]')) ? '[data-nc-tab]' : ''; };
  const pill = { waitFor: async () => p.waitForFunction(find, null, { timeout: 8000 }).catch(() => {}), click: async () => p.click((await p.evaluate(find)) || '.nc-pill') };
  const inView = async () => !!(await p.evaluate(find));

  // 1. the home's first screen: the launcher is there, without scrolling
  await p.goto(base + '/', { waitUntil: 'load' });
  await pill.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
  ok(await inView(), `${name}: launcher on the home's first screen`);
  if (viewport.width < 600) ok(await p.evaluate(find) === '[data-nc-tab]' && await p.evaluate(() => getComputedStyle(document.querySelector('.nc-pill')).display === 'none'), `${name}: the Contact tab wears his face, no floating face over the page`);
  await shot('1-home-first');

  // 2. ask on the home
  plan.push({ status: 200, line: 'Pour un restaurant : une page claire avec la carte, les horaires et WhatsApp. Demandez l’Aperçu gratuit.' });
  await pill.click();
  await p.locator('.nc-panel').waitFor({ state: 'visible' }); await p.waitForTimeout(400);
  await shot('2-home-open');
  await p.fill('.nc-in', 'Vous faites des sites pour les restaurants ?');
  await p.press('.nc-in', 'Enter');
  await p.locator('.nc-m.y', { hasText: 'restaurant' }).waitFor({ timeout: 5000 }).catch(() => {});
  ok(await p.locator('.nc-m.y', { hasText: 'restaurant' }).count() === 1, `${name}: a question on the home gets its answer`);
  ok(bodies[0] && bodies[0].page === 'home' && bodies[0].lang === 'fr' && bodies[0].title, `${name}: the route got page kind, language and title`);
  await shot('3-home-answer');

  // 2b. a real conversation (2026-12-06): streamed, with buttons, follow-ups and his memo, which goes back next turn
  plan.push({ status: 200, stream: true, line: 'Pour un restaurant, la formule Essentiel suffit :\n1. Décrivez le projet\n2. Demandez l’Aperçu gratuit', extra: { memo: 'Restaurant à BBA, site vitrine.', next: ['Et le menu en arabe ?', 'Combien de temps ?'], go: ['apercu', 'whatsapp'] } });
  await p.fill('.nc-in', 'Laquelle pour moi ?'); await p.press('.nc-in', 'Enter');
  await p.locator('.nc-gobtn').first().waitFor({ timeout: 5000 }).catch(() => {});
  const conv = await p.evaluate(() => ({ go: [...document.querySelectorAll('.nc-gobtn')].map((a) => a.getAttribute('href')), chips: [...document.querySelectorAll('.nc-chip')].map((c) => c.textContent), steps: (document.querySelectorAll('.nc-m.y')[document.querySelectorAll('.nc-m.y').length - 1] || {}).textContent, memo: JSON.parse(localStorage.getItem('numidea-chat')).memo }));
  ok(bodies[bodies.length - 1].chat === true && bodies[bodies.length - 1].stream === true, `${name}: the panel asks for the chat mode, streamed`);
  ok(/\n1\. Décrivez/.test(conv.steps || ''), `${name}: a streamed answer lands whole, its steps on their own lines`);
  ok(conv.go[0] === '/#contact' && /wa\.me\/213672412578\?text=.*Restaurant%20%C3%A0%20BBA/.test(conv.go[1] || ''), `${name}: his buttons: the Aperçu form, WhatsApp with his notes as the brief`);
  ok(conv.chips[0] === 'Et le menu en arabe ?' && conv.memo === 'Restaurant à BBA, site vitrine.', `${name}: his follow-ups take the chips' place; the memo is kept`);
  await shot('3b-home-conversation');

  // 3. another page: the conversation is there; the next answer follows it
  await p.goto(base + '/hub/lanterne/marque.html', { waitUntil: 'load' });
  await pill.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
  ok(await inView(), `${name}: launcher on a course page`);
  await p.evaluate(() => scrollTo(0, innerHeight * 2.2)); await p.waitForTimeout(400);
  await p.evaluate(() => window.scrollBy(0, -40)); await p.waitForTimeout(300);
  await pill.click();
  ok(await p.locator('.nc-m.u', { hasText: 'restaurants' }).count() === 1, `${name}: the home's question is still there on the course`);
  plan.push({ status: 500 }, { status: 200, line: 'La promesse d’abord : ce que le client gagne. Le logo vient la signer ensuite.' });
  await p.fill('.nc-in', 'Explique-moi cette leçon simplement');
  await p.press('.nc-in', 'Enter');
  await p.locator('.nc-err').waitFor({ timeout: 5000 }).catch(() => {});
  ok(await p.locator('.nc-err').count() === 1 && await p.locator('.nc-m.u', { hasText: 'cette leçon' }).count() === 1, `${name}: a failure keeps the question and says so`);
  const b2 = bodies[bodies.length - 1];
  ok(b2.memo === 'Restaurant à BBA, site vitrine.', `${name}: the memo goes back with the next question, on another page`);
  ok(b2.page === 'course' && /logo/i.test(b2.title) && b2.note && b2.history.length >= 3, `${name}: the course question carries kind, title, note and the home's turns`);
  await shot('4-course-fail');
  await p.click('.nc-retry');
  await p.locator('.nc-m.y', { hasText: 'promesse' }).waitFor({ timeout: 5000 }).catch(() => {});
  ok(await p.locator('.nc-m.y', { hasText: 'promesse' }).count() === 1 && await p.locator('.nc-err').count() === 0, `${name}: « Réessayer » recovers`);
  await shot('5-course-recovered');

  // 4. paused route: WhatsApp with the question written in
  plan.push({ status: 503 });
  await p.fill('.nc-in', 'Et pour une boutique ?'); await p.press('.nc-in', 'Enter');
  await p.locator('.nc-wa').waitFor({ timeout: 5000 }).catch(() => {});
  const wa = await p.locator('.nc-wa').getAttribute('href').catch(() => '');
  ok(/wa\.me\/213672412578\?text=.*boutique/.test(decodeURIComponent(wa || '')), `${name}: a paused route offers WhatsApp with the question`);
  await shot('6-paused');

  // 4b. the architect pass (2026-12-14): « Yasser · IA » in the head; ready to start = the handoff card, editable, under
  // his reply; « Continuer avec l'IA » closes it; a rating is one event; a reply he wasn't sure of offers two readings
  ok(/·\s*(IA)$/.test(await p.locator('.nc-h').textContent()) && /vrai Yasser.*WhatsApp/.test(await p.locator('.nc-real').textContent()), `${name}: the head says it is an AI and where the real Yasser answers`);
  plan.push({ status: 200, stream: true, line: 'Parfait. Le mieux maintenant : le vrai Yasser lance votre Aperçu.', extra: { memo: 'Restaurant à BBA, site vitrine, prêt à commencer.', next: [], go: [], job: 'project', outcome: 'handoff', handoff: { why: 'ready', now: false }, state: { job: 'project', hint: 0, unsure: 0, off: 0 } } });
  await p.fill('.nc-in', 'On peut commencer cette semaine ?'); await p.press('.nc-in', 'Enter');
  await p.locator('.nc-hand').waitFor({ timeout: 5000 }).catch(() => {});
  const hand = await p.evaluate(() => { const t = document.querySelector('.nc-hand-in'); return t && { text: t.value, wa: document.querySelector('.nc-gobtn--hand').href, form: document.querySelector('.nc-gobtn--alt').getAttribute('href') }; });
  ok(await p.locator('.nc-chips').isHidden(), `${name}: while the card is open, no chips compete with it`);
  await p.evaluate(() => { const l = document.querySelector('.nc-log'); l.scrollTop = l.scrollHeight; }); await shot('6a-handoff-card');
  ok(hand && /prêt à commencer/.test(hand.text) && /commencer cette semaine/.test(hand.text), `${name}: the handoff card holds his notes and the visitor's last questions`);
  await p.fill('.nc-hand-in', 'Restaurant à BBA, je veux démarrer lundi.');
  const wa2 = decodeURIComponent(await p.locator('.nc-gobtn--hand').getAttribute('href'));
  ok(/wa\.me\/213672412578\?text=.*démarrer lundi/s.test(wa2) && hand.form, `${name}: the edited brief is what WhatsApp sends; the contact form is the other door`);
  await shot('6b-handoff');
  await p.click('.nc-hand-stay');
  ok(await p.locator('.nc-hand').count() === 0 && await p.locator('.nc-rate-b').count() === 2, `${name}: « Continuer avec l'IA » closes the card; the rating shows`);
  const nEv = bodies.filter((x) => x.event).length;
  await p.locator('.nc-rate-b').first().click(); await p.waitForTimeout(300);
  const ev = bodies.filter((x) => x.event);
  ok(ev.length === nEv + 1 && ev[ev.length - 1].event === 'rate' && ev[ev.length - 1].val === 'up' && ev.some((x) => x.event === 'handoff_stay' && x.why === 'ready'), `${name}: the stay and the rating each send one event, no text`);
  plan.push({ status: 200, line: 'Vous parlez du site vitrine ou de la boutique en ligne ?', extra: { next: ['Le site vitrine', 'La boutique en ligne'], job: 'project', outcome: 'clarify', state: { job: 'project', hint: 0, unsure: 1, off: 0 } } }, { status: 200, line: 'Le site vitrine : la formule Essentiel.' });
  await p.fill('.nc-in', 'Et le truc avec le panier ?'); await p.press('.nc-in', 'Enter');
  await p.locator('.nc-chip--pick').first().waitFor({ timeout: 5000 }).catch(() => {});
  ok(await p.locator('.nc-chip--pick').count() === 2, `${name}: not sure: two readings to tap`);
  await p.locator('.nc-chip--pick').first().click();
  await p.locator('.nc-m.y', { hasText: 'Essentiel' }).waitFor({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(200);
  const last2 = bodies.filter((x) => !x.event).pop();
  ok(last2.state && last2.state.unsure === 1 && bodies.some((x) => x.event === 'clarify_pick'), `${name}: the pick is asked with the router's state, and counted`);
  await p.keyboard.press('Escape');
  ok(!(await p.locator('.nc-panel').isVisible()), `${name}: Escape closes the panel`);

  // 5. every public section: the launcher is on the first screen
  for (const path of PAGES) {
    await p.goto(base + path, { waitUntil: 'load' });
    await pill.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
    ok(await inView(), `${name}: launcher on ${path}`);
  }
  // Arabic: on the left, right to left
  await p.goto(base + '/ar/', { waitUntil: 'load' }); await pill.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
  const arSel = await p.evaluate(find);
  const ar = await p.evaluate((q) => { const e = q && document.querySelector(q); if (!e) return {}; const r = e.getBoundingClientRect(); return { left: r.left < innerWidth / 2, dir: document.querySelector('.nc').getAttribute('dir'), label: e.matches('[data-nc-tab]') ? e.getAttribute('aria-label') : document.querySelector('.nc-label').textContent }; }, arSel);
  ok(ar.left && ar.dir === 'rtl' && /كلّم ياسر/.test(ar.label || ''), `${name}: Arabic puts « كلّم ياسر » on the left, right to left`);
  await pill.click(); await p.waitForTimeout(500); await shot('7-ar-open'); await p.keyboard.press('Escape');
  // a game: the launcher folds to his face
  await p.goto(base + '/', { waitUntil: 'load' }); await pill.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
  await p.evaluate(() => document.documentElement.classList.add('arc-on')); await p.waitForTimeout(400);
  ok(await p.evaluate(() => document.querySelector('.nc').classList.contains('is-quiet')), `${name}: a game folds the launcher (quiet)`);
  ok(errs.length === 0, `${name}: no page errors${errs.length ? ' (' + errs.slice(0, 2).join(' | ') + ')' : ''}`);
  await ctx.close();
}
await visitor('desktop', { width: 1440, height: 900 });
await visitor('phone', { width: 390, height: 844 });
await b.close(); close();
if (fails.length) { console.error(`\n${fails.length} failed`); process.exit(1); }
console.log('\nchat walk: all checks pass');
