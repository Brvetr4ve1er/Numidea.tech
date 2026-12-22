/**
 * A Lanterne season (hub/lanterne/saison-01.html, 2026-12-14, thread « Make the Lanterne courses really teach »): the
 * owner's brief « Lantern — Playable Knowledge », Season 01 « CRYPTO / NEW GAME+ », built as a casebook. Every course is a
 * season, every chapter an episode, every episode four pages, and every page makes the reader act.
 *
 * Where things live:
 *   hub/src/lanterne/seasons/s01.json   the season: its eight episodes in number order (an episode with pages is open, the
 *                                       others show « soon »), each page's kind, each open episode's card, the calibration's
 *                                       right answers and the law card's sources
 *   lant.season.*                       the page's words (hub/src/i18n/{fr,en,ar}.json); episode and page titles are the
 *                                       brief's game titles, the same in every language, with the subject as subtitle
 *   hub/season.js, hub/css/season.css   the casebook's tabs and pages, the calibration, the card case and the printed manual
 *
 * A page of kind « ms » is a mission that already exists in a book (hub/src/lanterne/missions/<book>.<lang>.json), played by
 * hub/lesson.js from that book's file and kept in that book's key: a test passed here is passed in the atlas, and the game
 * (hub/game.js) pays it once, as it lists it in game.json « missions ». An episode's card is earned when its card mission's
 * test is passed (two thirds, as everywhere). Nothing here is a new reward: the card is the passed test, shown.
 *
 * Checked here: every mission a page or a card names is in its book's French file and listed in game.json, every
 * picture is a file, every key exists, every source is dated and on a reference host.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const SEASON = 's01';

export function saison(h) {
  const { LS, HUB, DICT, fail, json, need, esc, headFor, swap, menu, motionBtn, langSwitch, scripts, WA, TOOLS, WM, stFoot, gameBlock, enqMenu } = h;
  const F = join(LS, 'seasons', `${SEASON}.json`);
  if (!existsSync(F)) return null;
  const S = json(F); if (!S) return null;
  const at = `hub/src/lanterne/seasons/${SEASON}.json`;
  const GAME = existsSync(join(LS, 'game.json')) ? json(join(LS, 'game.json')) || {} : {};
  const books = {};
  const msOk = (book, id, where) => {
    if (!/^[a-z0-9-]+$/.test(book || '') || !/^[a-z0-9-]+$/.test(id || '')) return fail(`${at}: ${where} names no book and mission`);
    const f = join(LS, 'missions', `${book}.fr.json`);
    if (!existsSync(f)) return fail(`${at}: ${where}: the book « ${book} » has no missions file`);
    books[book] = books[book] || json(f);
    if (!books[book] || !books[book].missions) return fail(`${at}: ${where}: ${book}.fr.json has no « missions »`);
    if (!books[book].missions[id]) fail(`${at}: ${where}: « ${id} » is not a mission of ${book}`);
    if (!((GAME.missions || {})[book] || []).includes(id)) fail(`${at}: ${where}: ${book} ${id} is not in game.json « missions » (its test would pay nothing)`);
  };
  const k = (s) => need(`lant.season.${s}`, 'the season page');
  for (const s of ['title', 'desc', 'mast', 'skip', 'kicker', 'h1', 'lead', 'noscript']) k(s);
  for (const s of ['eps', 'soon', 'more', 'pages', 'cards', 'passed', 'pageN', 'of', 'prev', 'next', 'print', 'case', 'caseLead', 'manual', 'method', 'model', 'recall', 'def', 'locked', 'got', 'kuroAlt']) k('ui.' + s);
  if (!Array.isArray(S.eps) || S.eps.length !== 8) fail(`${at}: a season has eight episodes, 00 to 07`);
  const open = S.eps.filter((e) => e.pages);
  const T = (s) => `<bdi dir="ltr" lang="en">${esc(s)}</bdi>`;

  /* ---- the pages ---- */
  /* Kūro's beat: a pose from hub/bible/art and a line; hub/season.js swaps the pose (data-poses) as the page reacts */
  const beat = (pose, sayKey, poses) => {
    for (const a of poses || [pose]) if (!/^[a-z0-9-]+$/.test(a) || !existsSync(join(HUB, 'bible', 'art', a + '.webp'))) fail(`${at}: Kūro's pose hub/bible/art/${a}.webp is not a file`);
    return `<figure class="s1-beat" data-s1-beat${poses ? ` data-poses="${poses.join(' ')}"` : ''}><img class="s1-beat__k" src="../bible/art/${pose}.webp" alt="" loading="lazy" data-s1-pose><figcaption class="s1-beat__say" data-s1-say data-i18n="${sayKey}"></figcaption></figure>`;
  };
  const pageBody = (e, p, i) => {
    const key = `lant.season.p.${e.n}-${i + 1}`;
    k(`p.${e.n}-${i + 1}.t`);
    let body = `<p class="s1-page__t" data-i18n="${key}.t"></p>`;
    if (p.kind === 'ms') {
      msOk(p.book, p.ms, `EP.${e.n} page ${i + 1}`);
      body += `\n        <div class="ms js-only" data-ms="${p.ms}" data-ms-book="${p.book}"><p hidden data-ms-label>EP.${e.n} ${esc(e.title)}</p></div>`;
    } else if (p.kind === 'intro') {
      for (const b of ['b1', 'b2', 'b3']) k(`p.${e.n}-${i + 1}.${b}`);
      body += `\n        <div class="s1-intro"><img class="s1-intro__k" src="../bible/art/kuro-peek.webp" alt="" loading="lazy"><div><p data-i18n="${key}.b1"></p><p data-i18n="${key}.b2"></p><p class="s1-intro__go"><a href="#ep${e.n}-p3" data-i18n="${key}.b3"></a></p></div></div>`;
    } else if (p.kind === 'cal') {
      if (!S.cal || S.cal.ok.length !== 5 || S.cal.tag.length !== 5) fail(`${at}: the calibration has five questions (cal.ok, cal.tag)`);
      for (const s of ['go00', 'go06', 'goAll', 'score']) k(`p.${e.n}-${i + 1}.${s}`);
      const qs = S.cal.ok.map((ok, q) => {
        for (const s of ['ask', 'why', 'o.0', 'o.1', 'o.2']) k(`cal.${q}.${s}`);
        if (!open.some((x) => x.n === S.cal.tag[q])) fail(`${at}: calibration question ${q + 1} points to EP.${S.cal.tag[q]}, not an open episode`);
        return `<li class="s1-cal__q" data-ok="${ok}" data-tag="${S.cal.tag[q]}"><fieldset><legend data-i18n="lant.season.cal.${q}.ask"></legend><div class="s1-cal__o">${[0, 1, 2].map((j) => `<button type="button" class="ms-opt" data-i18n="lant.season.cal.${q}.o.${j}"></button>`).join('')}</div><p class="s1-cal__why" hidden data-i18n="lant.season.cal.${q}.why"></p></fieldset></li>`;
      }).join('\n          ');
      for (const [n, pg] of [['00', 2], ['06', 1]]) { const o = open.find((x) => x.n === n); if (!o || o.pages.length < pg) fail(`${at}: the result links to #ep${n}-p${pg}, not an open page`); }
      body += `\n        <ol class="s1-cal js-only" data-s1-cal>\n          ${qs}\n        </ol>\n        <div class="s1-cal__res" data-s1-res hidden aria-live="polite"><p><span data-i18n="${key}.score"></span> <b data-s1-score dir="ltr"></b></p><p data-go="00" hidden><a href="#ep00-p2" data-i18n="${key}.go00"></a></p><p data-go="06" hidden><a href="#ep06-p1" data-i18n="${key}.go06"></a></p><p data-go="all" hidden data-i18n="${key}.goAll"></p></div>`;
    } else if (p.kind === 'pass') {
      k(`p.${e.n}-${i + 1}.b1`);
      body += `\n        <p data-i18n="${key}.b1"></p>\n        <p class="s1-row"><a class="btn btn--amber" href="#card-${e.n}">${T(e.card ? (DICT.fr[`lant.season.ep.${e.n}.card`] || '') : '')}</a> <button type="button" class="btn js-only" data-s1-print="${e.n}" data-i18n="lant.season.ui.print"></button></p>`;
    } else if (p.kind === 'case') {
      /* the episode's calamity: the message that starts it, with Kūro's first beat */
      for (const b of ['say', 'from', 'msg', 'b1', 'b2', 'b3']) k(`p.${e.n}-${i + 1}.${b}`);
      body += `\n        <div class="s1-case">${beat(p.pose || 'kuro-peek', `${key}.say`)}
          <div class="s1-chat"><p class="s1-chat__from" data-i18n="${key}.from"></p><p class="s1-chat__msg" data-i18n="${key}.msg"></p></div>
          <p data-i18n="${key}.b1"></p><p data-i18n="${key}.b2"></p>
          <p class="s1-intro__go"><a href="#ep${e.n}-p${i + 2}" data-i18n="${key}.b3"></a></p>
        </div>`;
    } else if (p.kind === 'chain') {
      /* the tamper toy: a four-block ledger and two witness copies, played by hub/season.js (data-s1-chain) */
      if (!Array.isArray(p.amt) || p.amt.length !== 4 || !p.amt.every((x) => Number.isInteger(x) && x > 0)) fail(`${at}: EP.${e.n} page ${i + 1}: a chain page needs amt, four whole amounts`);
      if (!Array.isArray(p.poses) || p.poses.length !== 3) fail(`${at}: EP.${e.n} page ${i + 1}: a chain page needs poses, three pieces of art (start, broken, refused)`);
      for (const b of ['say', 'say2', 'say3', 'say4', 'amtL', 'cur', 'fix', 'mine', 'wit', 'witA', 'witB', 'ok', 'bad', 'refused', 'b1']) k(`p.${e.n}-${i + 1}.${b}`);
      for (let j = 0; j < 4; j++) k(`p.${e.n}-${i + 1}.blk.${j}`);
      const blocks = p.amt.map((a, j) => `<li class="s1-blk" data-blk="${j}"><p class="s1-blk__n" dir="ltr">#${j + 1}</p><p class="s1-blk__t" data-i18n="${key}.blk.${j}"></p><p class="s1-blk__a">${j === 1 ? `<label><span class="sr" data-i18n="${key}.amtL"></span><input type="number" inputmode="numeric" min="0" max="9999999" step="500" value="${a}" data-amt dir="ltr"></label>` : `<b dir="ltr" data-amt="${a}">${a}</b>`} <span data-i18n="${key}.cur"></span></p><p class="s1-blk__h" dir="ltr"><span aria-hidden="true">⛓</span> <code data-prev></code> → <code data-hash></code></p></li>`).join('');
      body += `\n        <div class="s1-chain js-only" data-s1-chain data-step="0">${beat(p.poses[0], `${key}.say`, p.poses)}
          <p class="s1-chain__mine" data-i18n="${key}.mine"></p>
          <ol class="s1-blks">${blocks}</ol>
          <p class="s1-row"><button type="button" class="btn" data-s1-fix disabled data-i18n="${key}.fix"></button></p>
          <div class="s1-wit"><p class="s1-wit__h" data-i18n="${key}.wit"></p><ul><li><span data-i18n="${key}.witA"></span> <code dir="ltr" data-wit></code> <b data-wit-v></b></li><li><span data-i18n="${key}.witB"></span> <code dir="ltr" data-wit></code> <b data-wit-v></b></li></ul></div>
          <p class="s1-chain__st" role="status" aria-live="polite" data-s1-st></p>
          <div class="s1-chain__end" hidden data-s1-end><p data-i18n="${key}.say4"></p><p data-i18n="${key}.b1"></p></div>
          <div hidden data-s1-say><span data-k="say2" data-i18n="${key}.say2"></span><span data-k="say3" data-i18n="${key}.say3"></span><span data-k="ok" data-i18n="${key}.ok"></span><span data-k="bad" data-i18n="${key}.bad"></span><span data-k="refused" data-i18n="${key}.refused"></span></div>
        </div>`;
    } else fail(`${at}: EP.${e.n} page ${i + 1}: the kind « ${p.kind} » is not one this page draws (ms, intro, cal, pass, case, chain)`);
    return body;
  };

  const law = (e) => {
    if (!e.law) return '';
    for (const s of ['h', 'p1', 'p2', 'note']) k('law.' + s);
    const src = (S.law && S.law.src) || [];
    if (!src.length || !src.every((x) => x.t && /^https:\/\//.test(x.u || '') && /^\d{4}-\d{2}-\d{2}$/.test(x.d || ''))) fail(`${at}: the law card needs src [{ t, u (https), d: "YYYY-MM-DD" }]`);
    return `
      <aside class="s1-law" aria-labelledby="law-${e.n} ep${e.n}-h">
        <h3 id="law-${e.n}" data-i18n="lant.season.law.h"></h3>
        <p data-i18n="lant.season.law.p1"></p>
        <p data-i18n="lant.season.law.p2"></p>
        <p class="s1-law__src"><span data-i18n="lant.season.law.note"></span> ${src.map((x) => `<a data-ref href="${esc(x.u)}" rel="noopener" target="_blank">${esc(x.t)}</a> <span dir="ltr">(${x.d})</span>`).join(' · ')}</p>
      </aside>`;
  };

  /* episodes not written yet are one quiet line after the open tabs, not a row of locked doors (owner's plan, 2026-12-21:
     a door is shown only if it opens); their titles stay in the season file */
  for (const e of S.eps) if (!/^0[0-7]$/.test(e.n) || !e.title) fail(`${at}: an episode needs n (00-07) and a title`);
  const later = S.eps.filter((e) => !e.pages).length;
  const tabs = S.eps.filter((e) => e.pages).map((e) => {
    k(`ep.${e.n}.sub`);
    return `<a class="s1-tab" href="#ep${e.n}" data-s1-tab="${e.n}"><b dir="ltr">${e.n}</b> ${T(e.title)}</a>`;
  }).concat(later ? [`<span class="s1-more"><b dir="ltr">+${later}</b> <span data-i18n="lant.season.ui.more"></span></span>`] : []).join('\n      ');

  const eps = open.map((e) => {
    if (e.pages.length !== 4) fail(`${at}: EP.${e.n} has ${e.pages.length} pages, four expected`);
    if (!e.card) fail(`${at}: EP.${e.n} has no card`);
    msOk(e.card.book, e.card.ms, `EP.${e.n}'s card`);
    const side = e.pages.map((p, i) => `<li><a href="#ep${e.n}-p${i + 1}" data-s1-page="${e.n}-${i + 1}"${p.kind === 'ms' ? ` data-book="${p.book}" data-ms="${p.ms}"` : ''}><span class="s1-side__n" dir="ltr">${i + 1}</span> ${T(p.title)} <span class="s1-ok" hidden>✓ <span class="sr" data-i18n="lant.season.ui.passed"></span></span></a></li>`).join('\n          ');
    const pages = e.pages.map((p, i) => `
      <article class="s1-page" id="ep${e.n}-p${i + 1}" data-kind="${p.kind}" aria-labelledby="ep${e.n}-p${i + 1}-h">
        <p class="s1-page__n"><span data-i18n="lant.season.ui.pageN"></span> ${i + 1} <span data-i18n="lant.season.ui.of"></span> ${e.pages.length}</p>
        <h3 class="s1-page__h" id="ep${e.n}-p${i + 1}-h" tabindex="-1">${T(p.title)}</h3>
        ${pageBody(e, p, i)}
        <p class="s1-pnav js-only">${i ? `<a class="btn" href="#ep${e.n}-p${i}" data-i18n="lant.season.ui.prev"></a>` : ''}${i < e.pages.length - 1 ? ` <a class="btn btn--amber" href="#ep${e.n}-p${i + 2}" data-i18n="lant.season.ui.next"></a>` : ''}</p>
      </article>`).join('');
    return `
    <section class="s1-ep" id="ep${e.n}" data-s1-ep="${e.n}" aria-labelledby="ep${e.n}-h">
      <header class="s1-ep__head">
        <p class="s1-ep__k" dir="ltr">EP.${e.n}</p>
        <h2 class="s1-ep__h" id="ep${e.n}-h">${T(e.title)}</h2>
        <p class="s1-ep__sub" data-i18n="lant.season.ep.${e.n}.sub"></p>
      </header>${law(e)}
      <div class="s1-spread">
        <nav class="s1-side" aria-labelledby="ep${e.n}-side ep${e.n}-h">
          <p class="s1-side__h" id="ep${e.n}-side" data-i18n="lant.season.ui.pages"></p>
          <ol>
          ${side}
          </ol>
          <p class="s1-side__c"><span data-i18n="lant.season.ui.cards"></span> <b data-s1-count dir="ltr">0 / ${open.length}</b></p>
          <p class="s1-side__bar" aria-hidden="true"><i data-s1-bar></i></p>
          <p><button type="button" class="btn js-only s1-side__print" data-s1-print="${e.n}" data-i18n="lant.season.ui.print"></button></p>
        </nav>
        <div class="s1-pages">${pages}
        </div>
      </div>
    </section>`;
  }).join('');

  const cards = open.map((e) => {
    for (const s of ['card', 'cardDef', 'cardRecall', 'cardLock']) k(`ep.${e.n}.${s}`);
    if (!/^[a-z0-9-]+$/.test(e.card.art || '') || !existsSync(join(HUB, 'bible', 'art', e.card.art + '.webp'))) fail(`${at}: EP.${e.n}'s card art hub/bible/art/${e.card.art}.webp is not a file`);
    return `
      <article class="s1-card" id="card-${e.n}" data-s1-card data-book="${e.card.book}" data-ms="${e.card.ms}">
        <p class="s1-card__n" dir="ltr">EP.${e.n}</p>
        <h3 class="s1-card__h"><bdi dir="ltr" lang="en" data-i18n="lant.season.ep.${e.n}.card"></bdi></h3>
        <img class="s1-card__art" src="../bible/art/${e.card.art}.webp" alt="" loading="lazy">
        <p class="s1-card__st"><span class="s1-card__lock" data-i18n="lant.season.ui.locked"></span><span class="s1-card__got" data-i18n="lant.season.ui.got"></span></p>
        <p class="s1-card__def"><b data-i18n="lant.season.ui.def"></b> <span data-i18n="lant.season.ep.${e.n}.cardDef"></span></p>
        <p class="s1-card__rc"><b data-i18n="lant.season.ui.recall"></b> <span data-i18n="lant.season.ep.${e.n}.cardRecall"></span></p>
        <p class="s1-card__how" data-i18n="lant.season.ep.${e.n}.cardLock"></p>
      </article>`;
  }).join('');

  const page = 'saison-01';
  let head = headFor('saison-01.html', 'lant.season', page, [['La Librairie Lanterne', ''], [DICT.fr['lant.season.mast'], 'saison-01.html']]);
  head = swap(head, '<link rel="stylesheet" href="../css/lanterne.css?v={{stamp}}">', '<link rel="stylesheet" href="../css/lanterne.css?v={{stamp}}">\n<link rel="stylesheet" href="../css/lesson.css?v={{stamp}}">\n<link rel="stylesheet" href="../css/season.css?v={{stamp}}">', 1, "the missions' and the season's sheets");
  const html = `${head}
<body class="lt lt-season">
<a class="skip" href="#main" data-i18n="lant.season.skip"></a>
<header class="mast lt-wrap">
  ${WM}
  <a class="mast__back" href="./" data-i18n="lant.ui.library"></a>
  <p class="mast__title" data-i18n="lant.season.mast"></p>
  ${motionBtn(' mast__motion')}
  ${langSwitch()}
  ${menu([['./', 'lant.ui.library'], ...(TOOLS ? [['outils.html', 'lant.tools.mast']] : []), ...enqMenu, ['./#comptoir', 'lant.shelf.cta'], [WA, 'lant.ui.wa'], ['../', 'lant.ui.studio']], true)}
</header>
<main id="main" class="lt-wrap s1" tabindex="-1">
  <header class="s1-head">
    <p class="s1-head__k" data-i18n="lant.season.kicker"></p>
    <h1 class="s1-head__h" data-i18n="lant.season.h1"></h1>
    <p class="s1-head__lead" data-i18n="lant.season.lead"></p>
    <noscript><p data-i18n="lant.season.noscript"></p></noscript>
  </header>
  <!-- the casebook: hub/season.js shows one episode and one page at a time (the address says which: #ep06-p3), marks the
       passed tests and the cards; without it every page reads in order -->
  <div class="s1-book" data-s1>
    <nav class="s1-tabs" data-i18n-aria="lant.season.ui.eps">
      ${tabs}
    </nav>${eps}
  </div>
  <section class="s1-case" id="cartes" aria-labelledby="cartes-h">
    <h2 class="s1-case__h" id="cartes-h" data-i18n="lant.season.ui.case"></h2>
    <p class="s1-case__lead" data-i18n="lant.season.ui.caseLead"></p>
    <div class="s1-cards">${cards}
    </div>
  </section>
  <!-- the printed manual's words: hub/season.js builds the manual from the passed missions' own text and these labels -->
  <div class="s1-words" hidden><span data-s1-w="manual" data-i18n="lant.season.ui.manual"></span><span data-s1-w="method" data-i18n="lant.season.ui.method"></span><span data-s1-w="model" data-i18n="lant.season.ui.model"></span><span data-s1-w="def" data-i18n="lant.season.ui.def"></span><span data-s1-w="recall" data-i18n="lant.season.ui.recall"></span></div>
  <section class="s1-manual" data-s1-manual aria-hidden="true"></section>
</main>
${stFoot('')}
<!-- hub/lanterne.js reads #lant-data for the page's kind; msNow: hub/lesson.js loads the missions at once (a page of missions) -->
<script type="application/json" id="lant-data">{"tools":[],"msNow":1}</script>${gameBlock('./#passeport')}
${scripts(['../lanterne.js', '../game.js', '../lesson.js', '../season.js', '../../assets/carry.js'])}
</body>
</html>
`;
  const runtime = new Set(Object.keys(DICT.fr).filter((key) => /^lant\.ui\.game\./.test(key)));
  return { out: { file: 'hub/lanterne/saison-01.html', name: 'lanterne/saison-01.html', page, html }, runtime, mast: [['saison-01.html', 'lant.season.mast']] };
}
