#!/usr/bin/env node
/* Builds the Tr4velerz Studio store (tr4velerz.studio = shop/, Vercel project numidea-shop) from
 * scripts/shop-data.mjs: the hub, the five sections and the bag, in FR (root), EN (/en/) and AR (/ar/),
 * plus shop/assets/catalog.js and shop/sitemap.xml. The CMF Buds product pages (shop/gadgets/cmf-buds-2a/,
 * shop/ar/gadgets/cmf-buds-2a/) are hand-written and only linked from here.
 *
 *   node scripts/build-shop.mjs          write the pages
 *   node scripts/build-shop.mjs --check  fail if a page on disk differs from what the data builds
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SECTIONS, PRODUCTS, WHATSAPP_FALLBACK } from './shop-data.mjs';
import { copyFileSync } from 'node:fs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'shop');
const BASE = 'https://tr4velerz.studio/';
const NUMIDEA = 'https://www.numedialab.dev/';
const LANGS = ['fr', 'en', 'ar'];
const PRE = { fr: '', en: 'en/', ar: 'ar/' };
const CHECK = process.argv.includes('--check');

// The width/height a Kūro pose really has (shop/assets/kuro/<m>.webp header), so a picture is never drawn at another
// shape than its own while it loads or inside a tilted sheet (merge of PR #54, 2026-11-29: every pose said 240x190).
const KDIM = new Map();
function kwh(m) {
  if (!KDIM.has(m)) {
    const b = readFileSync(join(ROOT, 'assets/kuro', m + '.webp'));
    const c = b.toString('latin1', 12, 16);
    let w, h;
    if (c === 'VP8X') { w = 1 + b.readUIntLE(24, 3); h = 1 + b.readUIntLE(27, 3); }
    else if (c === 'VP8 ') { w = b.readUInt16LE(26) & 0x3fff; h = b.readUInt16LE(28) & 0x3fff; }
    else { const v = b.readUInt32LE(21); w = (v & 0x3fff) + 1; h = ((v >> 14) & 0x3fff) + 1; }
    KDIM.set(m, `width="${w}" height="${h}"`);
  }
  return KDIM.get(m);
}

const T = {
  fr: {
    store: 'Tr4velerz Studio', tag: 'La boutique de l’univers Numidea',
    heroK: 'Comptoir des voyageurs', heroH: 'Choisis ta porte',
    heroSay: 'Salut, voyageur. Moi c’est Kūro. Ici on vend les objets de l’univers Numidea : vêtements, mangas, jeux, applis et gadgets. Choisis une porte, je te suis.',
    doors: 'Les portes', open: 'Ouvert', soon: 'Bientôt', enter: 'Entrer',
    showcase: 'En vitrine', how: 'Comment commander',
    steps: [
      ['Remplis ton sac', 'Ajoute les objets, choisis la couleur ou la taille.'],
      ['Envoie sur WhatsApp', 'Ton sac part en un message, avec un numéro de commande.'],
      ['Paie comme tu veux', 'À la livraison, ou par CCP / BaridiMob. On confirme tout sur WhatsApp.'],
    ],
    bag: 'Sac', bagH: 'Ton sac', bagEmpty: 'Ton sac est vide. Kūro attend que tu choisisses quelque chose.',
    add: 'Ajouter au sac', added: 'Dans le sac', see: 'Voir le produit', priceSoon: 'Prix bientôt',
    teaser: 'En préparation', waitH: 'Préviens-moi', waitBtn: 'Préviens-moi sur WhatsApp',
    waitMsg: (s) => `Bonjour Tr4velerz ! Prévenez-moi quand ${s} ouvre.`,
    shelfEmpty: 'Étagère en préparation', slot: 'Emplacement libre',
    back: 'Toutes les portes', qty: 'Quantité', remove: 'Retirer', total: 'Total',
    delivery: 'Livraison en plus, selon la wilaya : on te donne le prix sur WhatsApp.',
    form: { name: 'Nom et prénom', phone: 'Téléphone', wilaya: 'Wilaya', addr: 'Adresse (commune, rue)', pay: 'Paiement' },
    pays: [['cod', 'À la livraison'], ['ccp', 'CCP / BaridiMob'], ['ask', 'On en parle sur WhatsApp']],
    send: 'Envoyer la commande sur WhatsApp', sent: 'WhatsApp s’ouvre avec ta commande. Si rien ne s’ouvre, copie le message ci-dessous.',
    copy: 'Copier le message', copied: 'Copié',
    ref: 'Commande', msgHi: 'Bonjour Tr4velerz ! Je voudrais commander :',
    need: 'Il manque :', from: 'Un projet de', numidea: 'Numidea Labs', map: 'La Carte du monde Numidea',
    preview: 'Aperçu', previewNote: 'Aperçu dessiné à partir des illustrations de Kūro : la photo du vrai produit arrive avec le prix.',
    pSayReady: 'Ajoute-le au sac et envoie-le sur WhatsApp : on confirme tout avec toi, et tu paies à la livraison.',
    pSayTeaser: 'Pas encore en vente. Laisse-moi ton numéro sur WhatsApp et je te préviens le jour où il arrive.',
    waitItem: (s) => `Bonjour Tr4velerz ! Prévenez-moi quand « ${s} » est en vente.`,
    inSection: 'Rayon',
    fromK: 'Depuis la carte', fromSay: (c, s) => `Kūro t’a amené depuis la carte : bienvenue à ${c}. ${s} t’attend juste ici.`, fromGo: (s) => `Entrer dans ${s}`,
    langName: 'Français', skip: 'Aller au contenu', da: 'DA',
  },
  en: {
    store: 'Tr4velerz Studio', tag: 'The store of the Numidea world',
    heroK: 'The travellers’ counter', heroH: 'Pick your door',
    heroSay: 'Hi, traveller. I’m Kūro. This is where the objects of the Numidea world are sold: clothing, manga, games, apps and gadgets. Pick a door and I’ll follow you.',
    doors: 'The doors', open: 'Open', soon: 'Soon', enter: 'Enter',
    showcase: 'In the window', how: 'How to order',
    steps: [
      ['Fill your bag', 'Add the items, choose the colour or the size.'],
      ['Send it on WhatsApp', 'Your bag goes out as one message, with an order number.'],
      ['Pay your way', 'On delivery, or by CCP / BaridiMob. We confirm everything on WhatsApp.'],
    ],
    bag: 'Bag', bagH: 'Your bag', bagEmpty: 'Your bag is empty. Kūro is waiting for you to pick something.',
    add: 'Add to bag', added: 'In the bag', see: 'See the product', priceSoon: 'Price soon',
    teaser: 'In the works', waitH: 'Tell me first', waitBtn: 'Tell me on WhatsApp',
    waitMsg: (s) => `Hi Tr4velerz! Let me know when ${s} opens.`,
    shelfEmpty: 'Shelf in the works', slot: 'Empty slot',
    back: 'All the doors', qty: 'Quantity', remove: 'Remove', total: 'Total',
    delivery: 'Delivery is extra and depends on your wilaya: we give you the price on WhatsApp.',
    form: { name: 'Full name', phone: 'Phone', wilaya: 'Wilaya', addr: 'Address (town, street)', pay: 'Payment' },
    pays: [['cod', 'On delivery'], ['ccp', 'CCP / BaridiMob'], ['ask', 'Let’s talk on WhatsApp']],
    send: 'Send the order on WhatsApp', sent: 'WhatsApp opens with your order. If nothing opens, copy the message below.',
    copy: 'Copy the message', copied: 'Copied',
    ref: 'Order', msgHi: 'Hi Tr4velerz! I would like to order:',
    need: 'Missing:', from: 'A project by', numidea: 'Numidea Labs', map: 'The Numidea world map',
    preview: 'Preview', previewNote: 'A preview drawn from Kūro’s illustrations: the photo of the real product comes with the price.',
    pSayReady: 'Add it to your bag and send it on WhatsApp: we confirm everything with you, and you pay on delivery.',
    pSayTeaser: 'Not on sale yet. Leave me your number on WhatsApp and I’ll tell you the day it arrives.',
    waitItem: (s) => `Hi Tr4velerz! Let me know when “${s}” goes on sale.`,
    inSection: 'Aisle',
    fromK: 'From the map', fromSay: (c, s) => `Kūro brought you over from the map: welcome to ${c}. ${s} is right this way.`, fromGo: (s) => `Enter ${s}`,
    langName: 'English', skip: 'Skip to content', da: 'DA',
  },
  ar: {
    store: 'Tr4velerz Studio', tag: 'متجر عالم نوميديا',
    heroK: 'دكّان المسافرين', heroH: 'اختر بابك',
    heroSay: 'أهلًا أيها المسافر. أنا كورو. هنا تُباع أشياء عالم نوميديا: ملابس، مانغا، ألعاب، تطبيقات وأجهزة. اختر بابًا وسأتبعك.',
    doors: 'الأبواب', open: 'مفتوح', soon: 'قريبًا', enter: 'ادخل',
    showcase: 'في الواجهة', how: 'كيف تطلب',
    steps: [
      ['املأ حقيبتك', 'أضف الأشياء واختر اللون أو المقاس.'],
      ['أرسلها على واتساب', 'تذهب حقيبتك في رسالة واحدة مع رقم الطلب.'],
      ['ادفع كما تحب', 'عند الاستلام، أو عبر CCP / بريدي موب. نؤكد كل شيء على واتساب.'],
    ],
    bag: 'الحقيبة', bagH: 'حقيبتك', bagEmpty: 'حقيبتك فارغة. كورو ينتظر أن تختار شيئًا.',
    add: 'أضف إلى الحقيبة', added: 'في الحقيبة', see: 'شاهد المنتج', priceSoon: 'السعر قريبًا',
    teaser: 'قيد التحضير', waitH: 'أعلمني أولًا', waitBtn: 'أعلمني على واتساب',
    waitMsg: (s) => `مرحبًا Tr4velerz! أعلموني عندما يُفتح ${s}.`,
    shelfEmpty: 'رفّ قيد التحضير', slot: 'مكان شاغر',
    back: 'كل الأبواب', qty: 'الكمية', remove: 'إزالة', total: 'المجموع',
    delivery: 'التوصيل إضافي حسب الولاية: نعطيك السعر على واتساب.',
    form: { name: 'الاسم واللقب', phone: 'الهاتف', wilaya: 'الولاية', addr: 'العنوان (البلدية، الشارع)', pay: 'الدفع' },
    pays: [['cod', 'عند الاستلام'], ['ccp', 'CCP / بريدي موب'], ['ask', 'نتحدث على واتساب']],
    send: 'أرسل الطلب على واتساب', sent: 'يُفتح واتساب مع طلبك. إن لم يُفتح شيء، انسخ الرسالة أدناه.',
    copy: 'انسخ الرسالة', copied: 'نُسخت',
    ref: 'الطلب', msgHi: 'مرحبًا Tr4velerz! أود أن أطلب:',
    need: 'ينقص:', from: 'مشروع من', numidea: 'Numidea Labs', map: 'خريطة عالم نوميديا',
    preview: 'معاينة', previewNote: 'معاينة مرسومة من رسومات كورو: صورة المنتج الحقيقي تصل مع السعر.',
    pSayReady: 'أضفه إلى حقيبتك وأرسله على واتساب: نؤكد كل شيء معك، وتدفع عند الاستلام.',
    pSayTeaser: 'ليس للبيع بعد. اترك لي رقمك على واتساب وسأخبرك يوم وصوله.',
    waitItem: (s) => `مرحبًا Tr4velerz! أعلموني عندما يصبح «${s}» متاحًا للبيع.`,
    inSection: 'القسم',
    fromK: 'من الخريطة', fromSay: (c, s) => `كورو أحضرك من الخريطة: مرحبًا بك في ${c}. ${s} ينتظرك هنا.`, fromGo: (s) => `ادخل ${s}`,
    langName: 'العربية', skip: 'انتقل إلى المحتوى', da: 'دج',
  },
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (n, l) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, l === 'en' ? ',' : '\u202F')}\u00A0${T[l].da}`;
const url = (l, path = '') => '/' + PRE[l] + path;
const abs = (l, path = '') => BASE + PRE[l] + path;
const isOpen = (s) => PRODUCTS.some((p) => p.section === s.id && p.ready);

function head(l, { title, desc, path, noindex }) {
  const alt = LANGS.map((x) => `<link rel="alternate" hreflang="${x}" href="${abs(x, path)}">`).join('\n');
  return `<!doctype html>
<html lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}<link rel="canonical" href="${abs(l, path)}">
${alt}
<link rel="alternate" hreflang="x-default" href="${abs('fr', path)}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${abs(l, path)}"><meta property="og:image" content="${BASE}assets/og.jpg">
<meta name="theme-color" content="#211E1B">
<link rel="preload" href="/assets/fonts/archivo-cond-900-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/store.css">
<script src="/config.js" defer></script>
<script src="/assets/catalog.js" defer></script>
<script src="/assets/store.js" defer></script>
</head>`;
}

function top(l, path) {
  const t = T[l];
  const langs = LANGS.filter((x) => x !== l).map((x) => `<a href="${url(x, path)}" hreflang="${x}" lang="${x}">${T[x].langName}</a>`).join('');
  return `<body data-lang="${l}">
<a class="skip" href="#main">${t.skip}</a>
<header class="bar">
  <a class="brand" href="${url(l)}"><span class="brand__mark" aria-hidden="true">T4</span><span class="brand__name" dir="ltr">Tr4velerz<b>Studio</b></span></a>
  <nav class="bar__nav" aria-label="${esc(t.doors)}">
    <span class="bar__langs">${langs}</span>
    <a class="bagbtn" href="${url(l, 'sac/')}"><span>${t.bag}</span><b class="g-num" data-bag-count>0</b></a>
  </nav>
</header>
<div class="tape" aria-hidden="true"><span>${esc(t.tag)} · ${esc(t.tag)} · ${esc(t.tag)} · ${esc(t.tag)} · ${esc(t.tag)}</span></div>`;
}

function foot(l) {
  const t = T[l];
  return `<footer class="foot">
  <img class="foot__cat" src="/assets/kuro/leave.webp" width="240" height="209" alt="" loading="lazy">
  <p class="foot__from">${t.from} <a href="${NUMIDEA}${l === 'fr' ? '' : l + '/'}?from=tr4velerz">${t.numidea}</a></p>
  <p class="foot__links"><a href="${NUMIDEA}carte/?from=tr4velerz">${t.map}</a> · <span dir="ltr">tr4velerz.studio</span></p>
</footer>
</body>
</html>
`;
}

function say(l, kuro, text, cls = '') {
  return `<div class="say ${cls}">
  <img class="say__cat" src="/assets/kuro/${kuro}.webp" alt="" ${kwh(kuro)}>
  <div class="say__box"><p class="say__who g-label">Kūro</p><p class="say__txt">${esc(text)}</p></div>
</div>`;
}

const pageOf = (p, l) => (p.page ? p.page[l] : PRE[l] + 'p/' + p.id + '/');
const shown = () => PRODUCTS.filter((p) => p.showcase !== false);

// The sticker-sheet preview (owner pick, round 2): Kūro's poses on a white sheet, marked "Aperçu".
function sheet(l, p, big = false) {
  const moods = (p.moods || []).slice(0, 6);
  return `<div class="sheet${big ? ' sheet--big' : ''}" role="img" aria-label="${esc(`${T[l].preview} · ${p.name[l]}`)}">
  ${moods.map((m, i) => `<img class="sheet__s sheet__s--${i + 1}" src="/assets/kuro/${m}.webp" alt="" loading="lazy" ${kwh(m)}>`).join('')}
  <span class="sheet__cut" aria-hidden="true"></span>
</div>`;
}

function pic(l, p, big = false) {
  if (p.img) return `<img src="/${p.img}" alt="" loading="lazy" width="560" height="559">`;
  if (p.mock === 'sheet') return sheet(l, p, big);
  return `<img class="card__kuro" src="/assets/kuro/${p.kuro || 'judge'}.webp" alt="" loading="lazy" ${kwh(p.kuro || 'judge')}>`;
}

function chips(l, p) {
  const t = T[l];
  return (p.ready ? '' : `<span class="chip chip--soon g-label">${t.teaser}</span>`)
    + (!p.img && p.mock ? `<span class="chip chip--mock g-label">${t.preview}</span>` : '');
}

function opts(l, p) {
  return p.ready && p.options
    ? `<label class="card__opt"><span class="g-label">${esc(p.options.label[l])}</span><select data-opt="${p.id}">${p.options.values.map((v) => `<option value="${v.id}">${esc(v[l])}</option>`).join('')}</select></label>`
    : '';
}

function priceTag(l, p) {
  return p.price != null ? `<p class="card__price g-num">${fmt(p.price, l)}</p>` : `<p class="card__price card__price--soon g-label">${T[l].priceSoon}</p>`;
}

function card(l, p) {
  const t = T[l];
  const page = `<a class="g-btn" href="/${pageOf(p, l)}">${t.see}</a>`;
  const add = p.ready && p.price != null ? `<button class="g-btn g-btn--hot" type="button" data-add="${p.id}" data-added="${esc(t.added)}">${t.add}</button>` : '';
  return `<article class="card${p.ready ? '' : ' card--teaser'}" id="p-${p.id}">
  <div class="card__pic">${pic(l, p)}${chips(l, p)}</div>
  <div class="card__body">
    <h3 class="card__name"><a href="/${pageOf(p, l)}">${esc(p.name[l])}</a></h3>
    ${p.note ? `<p class="card__note">${esc(p.note[l])}</p>` : ''}
    ${priceTag(l, p)}
    ${opts(l, p)}
    <div class="card__go">${add}${page}</div>
  </div>
</article>`;
}

// A product's own page (owner pick, round 2: real pages generated from the catalogue).
function product(l, p) {
  const t = T[l];
  const s = SECTIONS.find((x) => x.id === p.section);
  const path = pageOf(p, l).slice(PRE[l].length);
  const buy = p.ready && p.price != null
    ? `${opts(l, p)}<div class="card__go"><button class="g-btn g-btn--hot g-btn--big" type="button" data-add="${p.id}" data-added="${esc(t.added)}">${t.add}</button><a class="g-btn" href="${url(l, 'sac/')}">${t.bag}</a></div>`
    : (() => { const m = t.waitItem(p.name[l]); return `<div class="wait"><p class="g-label">${t.waitH}</p><a class="g-btn g-btn--hot" data-wa="${esc(m)}" href="https://wa.me/${WHATSAPP_FALLBACK}?text=${encodeURIComponent(m)}" target="_blank" rel="noopener">${t.waitBtn}</a></div>`; })();
  return head(l, { title: `${p.name[l]} · ${t.store}`, desc: `${p.name[l]}${p.note ? '. ' + p.note[l] : ''}. ${s.name[l]}, ${t.store}.`, path, noindex: !p.ready }) + '\n' + top(l, path) + `
<main id="main" class="prod sec--${s.id}">
  <p class="crumb"><a href="${url(l)}">${esc(t.back)}</a> / <a href="${url(l, s.id + '/')}">${esc(s.name[l])}</a></p>
  <div class="prod__grid">
    <div class="prod__pic card__pic">${pic(l, p, true)}${chips(l, p)}</div>
    <section class="prod__info">
      <p class="g-label">${t.inSection} ${s.n} · ${esc(s.name[l])}</p>
      <h1 class="hero__h prod__h">${esc(p.name[l])}</h1>
      ${p.note ? `<p class="sec__sub">${esc(p.note[l])}</p>` : ''}
      ${priceTag(l, p)}
      ${buy}
      <p class="sac__note">${esc(t.delivery)}</p>
      ${!p.img && p.mock ? `<p class="prod__mock">${esc(t.previewNote)}</p>` : ''}
      ${say(l, p.ready ? s.kuro : 'peek', p.ready ? t.pSayReady : t.pSayTeaser)}
    </section>
  </div>
</main>
` + foot(l);
}

function slots(l, n) {
  return Array.from({ length: n }, () => `<div class="slot" aria-hidden="true"><span class="slot__lock"></span><span class="g-label">${T[l].slot}</span></div>`).join('\n');
}

/* Visitors from La Carte (www.numedialab.dev/carte/) land on / with ?from=numidea&city=<slug>[&lang=en|ar]
   (asked by the map thread, 2026-11-29). store.js shows this strip for the city's section, with the map's
   city sticker when there is one, and moves to the asked language's hub. */
const slug = (s) => s.city.fr.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function fromStrip(l) {
  const t = T[l];
  const cities = Object.fromEntries(SECTIONS.map((s) => {
    const c = slug(s);
    const img = existsSync(join(ROOT, `assets/kuro/city-${c}.webp`)) ? `/assets/kuro/city-${c}.webp` : `/assets/kuro/${s.kuro}.webp`;
    return [c, { say: t.fromSay(s.city[l], s.name[l]), go: t.fromGo(s.name[l]), href: url(l, s.id + '/'), img, door: s.id }];
  }));
  return `<div class="from" data-from="${esc(JSON.stringify(cities))}" data-langs="${esc(JSON.stringify(Object.fromEntries(LANGS.map((x) => [x, url(x)]))))}" data-lang="${l}" hidden>
  <img class="from__cat" alt="" width="120" height="120">
  <div class="from__box"><p class="g-label">${esc(t.fromK)}</p><p class="from__txt"></p><a class="g-btn g-btn--hot" href="#"></a></div>
</div>`;
}

function hub(l) {
  const t = T[l];
  const doors = SECTIONS.map((s) => {
    const open = isOpen(s);
    return `<li class="door door--${s.id}${open ? ' is-open' : ''}">
  <a href="${url(l, s.id + '/')}">
    <span class="door__n g-num" aria-hidden="true">${s.n}</span>
    <span class="door__city g-label">${esc(s.city[l])}</span>
    <span class="door__name">${esc(s.name[l])}</span>
    <span class="door__sub">${esc(s.sub[l])}</span>
    <span class="chip ${open ? 'chip--open' : 'chip--soon'} g-label">${open ? t.open : t.soon}</span>
    <img class="door__cat" src="/assets/kuro/${s.kuro}.webp" alt="" loading="lazy" ${kwh(s.kuro)}>
  </a>
</li>`;
  }).join('\n');
  const win = shown().slice(0, 4);
  const showcase = win.map((p) => card(l, p)).join('\n') + '\n' + slots(l, Math.max(0, 3 - win.length));
  const steps = t.steps.map(([h, p], i) => `<li><span class="step__n g-num" aria-hidden="true">${i + 1}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join('');
  return head(l, { title: `${t.store} · ${t.tag}`, desc: t.heroSay, path: '' }) + '\n' + top(l, '') + `
<main id="main">
  <section class="hero">
    <p class="g-label hero__k">${esc(t.heroK)}</p>
    <h1 class="hero__h">${esc(t.heroH)}</h1>
    ${fromStrip(l)}
    ${say(l, 'love', t.heroSay, 'say--hero')}
  </section>
  <section class="band" aria-labelledby="h-doors">
    <h2 class="band__h" id="h-doors"><span class="g-label">${SECTIONS.length}</span> ${esc(t.doors)}</h2>
    <ul class="doors">
${doors}
    </ul>
  </section>
  <section class="band" aria-labelledby="h-show">
    <h2 class="band__h" id="h-show">${esc(t.showcase)}</h2>
    <div class="shelf">
${showcase}
    </div>
  </section>
  <section class="band band--ink" aria-labelledby="h-how">
    <h2 class="band__h" id="h-how">${esc(t.how)}</h2>
    <ol class="steps">${steps}</ol>
  </section>
</main>
` + foot(l);
}

function section(l, s) {
  const t = T[l];
  const items = PRODUCTS.filter((p) => p.section === s.id);
  const open = isOpen(s);
  const waitTxt = t.waitMsg(s.name[l]);
  const wait = !open || s.kind === 'digital'
    ? `<div class="wait"><p class="g-label">${t.waitH}</p><a class="g-btn g-btn--hot" data-wa="${esc(waitTxt)}" href="https://wa.me/${WHATSAPP_FALLBACK}?text=${encodeURIComponent(waitTxt)}" target="_blank" rel="noopener">${t.waitBtn}</a></div>`
    : '';
  const shelf = items.map((p) => card(l, p)).join('\n') + '\n' + slots(l, Math.max(0, 3 - items.length));
  return head(l, { title: `${s.name[l]} · ${t.store}`, desc: `${s.sub[l]}. ${s.say[l]}`, path: s.id + '/', noindex: !open }) + '\n' + top(l, s.id + '/') + `
<main id="main" class="sec sec--${s.id}">
  <p class="crumb"><a href="${url(l)}">← ${esc(t.back)}</a></p>
  <section class="sec__head">
    <span class="sec__n g-num" aria-hidden="true">${s.n}</span>
    <p class="g-label">${esc(s.city[l])} · ${open ? t.open : t.soon}</p>
    <h1 class="hero__h">${esc(s.name[l])}</h1>
    <p class="sec__sub">${esc(s.sub[l])}</p>${s.lead ? `\n    <p class="sec__lead">${esc(s.lead[l])}</p>` : ''}
    ${say(l, s.kuro, s.say[l])}
    ${wait}
  </section>
  <section class="band" aria-label="${esc(s.name[l])}">
    <div class="shelf">
${shelf}
    </div>
  </section>
</main>
` + foot(l);
}

function bag(l) {
  const t = T[l];
  const f = t.form;
  const pays = t.pays.map(([v, n], i) => `<label class="pay"><input type="radio" name="pay" value="${v}"${i === 0 ? ' checked' : ''}><span>${esc(n)}</span></label>`).join('');
  return head(l, { title: `${t.bagH} · ${t.store}`, desc: t.delivery, path: 'sac/', noindex: true }) + '\n' + top(l, 'sac/') + `
<main id="main" class="sacpage">
  <p class="crumb"><a href="${url(l)}">← ${esc(t.back)}</a></p>
  <h1 class="hero__h">${esc(t.bagH)}</h1>
  <div class="sac" data-sac>
    <div class="sac__empty" data-sac-empty>${say(l, 'judge', t.bagEmpty)}</div>
    <ul class="sac__list" data-sac-list></ul>
    <p class="sac__total" data-sac-total hidden><span class="g-label">${t.total}</span> <b class="g-num" data-sac-sum></b></p>
    <p class="sac__note">${esc(t.delivery)}</p>
    <form class="order" data-order hidden novalidate>
      <label><span class="g-label">${f.name}</span><input id="o-name" name="name" autocomplete="name" required></label>
      <label><span class="g-label">${f.phone}</span><input id="o-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" required></label>
      <label><span class="g-label">${f.wilaya}</span><input id="o-wilaya" name="wilaya" autocomplete="address-level1" required></label>
      <label><span class="g-label">${f.addr}</span><input id="o-addr" name="addr" autocomplete="street-address" required></label>
      <fieldset><legend class="g-label">${f.pay}</legend><div class="pays">${pays}</div></fieldset>
      <p class="order__err" data-order-err role="alert" hidden></p>
      <button class="g-btn g-btn--hot g-btn--big" type="submit">${t.send}</button>
      <div class="order__done" data-order-done hidden>
        <p>${esc(t.sent)}</p>
        <pre class="order__msg" data-order-msg></pre>
        <button class="g-btn" type="button" data-copy data-copied="${esc(t.copied)}">${t.copy}</button>
      </div>
    </form>
  </div>
</main>
` + foot(l);
}

function catalogJs() {
  const data = {
    wa: WHATSAPP_FALLBACK,
    t: Object.fromEntries(LANGS.map((l) => [l, {
      qty: T[l].qty, remove: T[l].remove, ref: T[l].ref, hi: T[l].msgHi, total: T[l].total, need: T[l].need, da: T[l].da,
      form: T[l].form, pays: Object.fromEntries(T[l].pays),
    }])),
    products: Object.fromEntries(PRODUCTS.filter((p) => p.ready && p.price != null).map((p) => [p.id, {
      name: p.name, price: p.price, max: p.max || 5, img: p.img || null, kuro: p.kuro || 'judge',
      options: p.options ? Object.fromEntries(p.options.values.map((v) => [v.id, { fr: v.fr, en: v.en, ar: v.ar }])) : null,
    }])),
  };
  return `/* Generated by scripts/build-shop.mjs from scripts/shop-data.mjs. Do not edit by hand. */\nwindow.TR4 = ${JSON.stringify(data).replace(/</g, '\\u003c')};\n`;
}

function sitemap() {
  const pages = [''].concat(SECTIONS.filter(isOpen).map((s) => s.id + '/'), PRODUCTS.filter((p) => p.ready && !p.page).map((p) => 'p/' + p.id + '/'));
  const rows = pages.map((p) => LANGS.map((l) => `<url><loc>${abs(l, p)}</loc>${LANGS.map((x) => `<xhtml:link rel="alternate" hreflang="${x}" href="${abs(x, p)}"/>`).join('')}</url>`).join('\n')).join('\n');
  const buds = ['gadgets/cmf-buds-2a/', 'ar/gadgets/cmf-buds-2a/'].map((p) => `<url><loc>${BASE}${p}</loc><xhtml:link rel="alternate" hreflang="fr-DZ" href="${BASE}gadgets/cmf-buds-2a/"/><xhtml:link rel="alternate" hreflang="ar-DZ" href="${BASE}ar/gadgets/cmf-buds-2a/"/></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${rows}\n${buds}\n</urlset>\n`;
}


/* ---- Numidea's shop window (owner pick, survey round 2, 2026-11-29: peek a) ----
   Three cards under the home portals of www.numedialab.dev, built from this catalogue: the showcase products
   first, then the next sections still in the works. Writes the French markup into index.html between the
   tr4-window markers, the three dictionaries' tr4win.* keys into assets/i18n/{fr,en,ar}.js between theirs, and
   copies the pictures it needs to assets/tr4/ (Numidea's CSP serves images from its own origin only).
   en/ and ar/ are then baked by build-lang.mjs as usual. The links stay the French store paths, like the portals. */
const SITE = join(ROOT, '..');
const W = {
  fr: { h: 'En vitrine sur Tr4velerz', soon: 'Bientôt', preview: 'Aperçu', go: 'Voir', tab: ' (nouvel onglet)' },
  en: { h: 'In the Tr4velerz window', soon: 'Soon', preview: 'Preview', go: 'See', tab: ' (opens in a new tab)' },
  ar: { h: 'في واجهة Tr4velerz', soon: 'قريبًا', preview: 'معاينة', go: 'شاهد', tab: ' (يفتح في تبويب جديد)' },
};
function windowItems() {
  const prods = shown().slice(0, 3).map((p) => ({ kind: 'p', p, s: SECTIONS.find((x) => x.id === p.section) }));
  const used = new Set(prods.map((x) => x.s.id));
  const secs = SECTIONS.filter((s) => !used.has(s.id) && !isOpen(s)).slice(0, 3 - prods.length).map((s) => ({ kind: 's', s }));
  return prods.concat(secs);
}
const pics = new Set();
const tpic = (file) => { pics.add(file); return 'assets/tr4/' + file.split('/').pop(); };
function windowHtml() {
  const t = W.fr;
  const items = windowItems().map((it, i) => {
    const k = `tr4win.${i + 1}`;
    const href = BASE + (it.kind === 'p' ? pageOf(it.p, 'fr') : it.s.id + '/') + '?from=numidea';
    let pic;
    if (it.kind === 'p' && it.p.img) pic = `<img src="${tpic(it.p.img)}" alt="" loading="lazy" width="560" height="559">`;
    else if (it.kind === 'p' && it.p.mock === 'sheet') pic = `<span class="tr4c-sheet">${it.p.moods.slice(0, 6).map((m) => `<img src="${tpic('assets/kuro/' + m + '.webp')}" alt="" loading="lazy" ${kwh(m)}>`).join('')}</span>`;
    else pic = `<img class="tr4c-cat" src="${tpic('assets/kuro/' + (it.kind === 'p' ? it.p.kuro || 'judge' : it.s.kuro) + '.webp')}" alt="" loading="lazy" ${kwh(it.kind === 'p' ? it.p.kuro || 'judge' : it.s.kuro)}>`;
    const chip = it.kind === 'p' && it.p.ready && it.p.price != null ? `${k}.price` : `${k}.chip`;
    return `      <li class="tr4c"><a class="tr4c-a" href="${href}" target="_blank" rel="noopener">
        <span class="tr4c-pic" aria-hidden="true">${pic}</span>
        <span class="tr4c-k" data-i18n="${k}.k">${esc(windowKeys('fr')[`${k}.k`])}</span>
        <span class="tr4c-name" data-i18n="${k}.name">${windowKeys('fr')[`${k}.name`]}</span>
        <span class="tr4c-chip" data-i18n="${chip}">${esc(windowKeys('fr')[chip])}</span>
      </a></li>`;
  }).join('\n');
  return `<!-- tr4-window:start (generated by scripts/build-shop.mjs from scripts/shop-data.mjs: edit there) -->
    <section class="tr4win" aria-labelledby="tr4win-h">
      <h2 class="tr4win-h" id="tr4win-h" data-i18n="tr4win.h">${esc(t.h)}</h2>
      <ul class="tr4win-row">
${items}
      </ul>
    </section>
    <!-- tr4-window:end -->`;
}
function windowKeys(l) {
  const w = W[l];
  const o = { 'tr4win.h': w.h };
  windowItems().forEach((it, i) => {
    const k = `tr4win.${i + 1}`;
    if (it.kind === 'p') {
      const p = it.p;
      o[`${k}.k`] = `${it.s.name[l]}${!p.img && p.mock ? ' · ' + w.preview : ''}`;
      o[`${k}.name`] = esc(p.name[l]) + `<span class="sr-only">${w.tab}</span>`;
      if (p.ready && p.price != null) o[`${k}.price`] = fmt(p.price, l);
      else o[`${k}.chip`] = p.ready ? T[l].priceSoon : w.soon;
    } else {
      o[`${k}.k`] = `${it.s.city[l]} · ${it.s.sub[l]}`;
      o[`${k}.name`] = esc(it.s.name[l]) + `<span class="sr-only">${w.tab}</span>`;
      o[`${k}.chip`] = w.soon;
    }
  });
  return o;
}
const site = new Map();
{
  const between = (text, a, b, body, file) => {
    const i = text.indexOf(a), j = text.indexOf(b);
    if (i < 0 || j < i) throw new Error(`${file}: markers ${a} … ${b} not found`);
    return text.slice(0, i) + body + text.slice(j + b.length);
  };
  const idx = readFileSync(join(SITE, 'index.html'), 'utf8');
  // the home's shop window was retired on 2026-12-09 (owner, sales page audit): the markers are gone from
  // index.html, so the window is written only if they come back; the dictionaries keep its keys
  if (idx.includes('<!-- tr4-window:start')) site.set('index.html', between(idx, '<!-- tr4-window:start', '<!-- tr4-window:end -->', windowHtml(), 'index.html'));
  for (const l of LANGS) {
    const f = `assets/i18n/${l}.js`;
    const keys = Object.entries(windowKeys(l)).map(([k, v]) => `  '${k}': ${JSON.stringify(v)},`).join('\n');
    site.set(f, between(readFileSync(join(SITE, f), 'utf8'), '  /* tr4-window:start', '/* tr4-window:end */',
      `  /* tr4-window:start (generated by scripts/build-shop.mjs: edit scripts/shop-data.mjs) */\n${keys}\n  /* tr4-window:end */`, f));
  }
}

const out = new Map();
for (const l of LANGS) {
  out.set(PRE[l] + 'index.html', hub(l));
  for (const s of SECTIONS) out.set(PRE[l] + s.id + '/index.html', section(l, s));
  out.set(PRE[l] + 'sac/index.html', bag(l));
  for (const p of PRODUCTS) if (!p.page) out.set(PRE[l] + 'p/' + p.id + '/index.html', product(l, p));
}
out.set('assets/catalog.js', catalogJs());
out.set('sitemap.xml', sitemap());

let bad = 0;
for (const [rel, body] of out) {
  const file = join(ROOT, rel);
  if (CHECK) {
    if (!existsSync(file) || readFileSync(file, 'utf8') !== body) { console.error(`stale: shop/${rel}`); bad++; }
  } else {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, body);
  }
}
for (const [rel, body] of site) {
  const file = join(SITE, rel);
  if (readFileSync(file, 'utf8') === body) continue;
  if (CHECK) { console.error(`stale: ${rel} (the Tr4velerz shop window)`); bad++; } else writeFileSync(file, body);
}
for (const f of pics) {
  const src = join(ROOT, f), dst = join(SITE, 'assets/tr4', f.split('/').pop());
  if (existsSync(dst) && readFileSync(dst).equals(readFileSync(src))) continue;
  if (CHECK) { console.error(`stale: assets/tr4/${f.split('/').pop()}`); bad++; } else { mkdirSync(dirname(dst), { recursive: true }); copyFileSync(src, dst); }
}
if (CHECK && bad) { console.error(`${bad} store file(s) out of date: run node scripts/build-shop.mjs`); process.exit(1); }
console.log(CHECK ? `store: ${out.size} files up to date` : `store: wrote ${out.size} files`);
