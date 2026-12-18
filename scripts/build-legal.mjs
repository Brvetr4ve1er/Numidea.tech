#!/usr/bin/env node
/**
 * Builds the legal notice + privacy policy from scripts/legal-data.mjs —
 * part of `npm run build`.
 *
 *   all owner fields set  → writes legal/index.html and fills the LEGAL marker
 *                           regions in index.html (footer + contact form links)
 *   any field still null  → writes nothing, empties the marker regions, and
 *                           lists what is missing
 *   --preview             → writes legal-preview/index.html with the gaps
 *                           marked (git-ignored, never deployed)
 *   --check               → exit 1 if legal/ or the marker regions are not what
 *                           the data says they should be
 *
 * The three languages are all in the page; html[lang] (set before paint by
 * the head resolver) shows one, so no text is swapped after paint.
 * The head carries the share tags every published page has (og:*, twitter:*,
 * check.mjs 18, which checks this template before the page is published);
 * og:url and og:locale follow ?lang= as the canonical does.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, BASE, THEMES, LANGS, DEPLOY, isDeploySkipped, isDeployPathSkipped } from './site.mjs';
import { LEGAL, missing } from './legal-data.mjs';
import { loadDicts, toMarkup, esc } from './lib/i18n.mjs';
import { withCsp } from './lib/csp.mjs';
import { withGtag } from './lib/gtag.mjs';
import { AYN } from './lib/ayn.mjs';
import { LOCKUP } from './lib/wordmark.mjs';

// each theme's page colour (themes.css --void), for the browser's own bar
const VOID = Object.fromEntries([...readFileSync(join(ROOT, 'assets/themes.css'), 'utf8').matchAll(/:root\[data-theme="([a-z]+)"\]\{([^}]*)\}/g)]
  .map((m) => [m[1], /--void:\s*(#[0-9a-fA-F]{6})/.exec(m[2])[1]]));
const stamp =() => (readFileSync(join(ROOT, 'index.html'), 'utf8').match(/\?v=(\d+)/) || [, '1'])[1];

/* a value, or (preview only) a visible gap marker */
function val(v, path, preview) {
  if (v === null || v === undefined) {
    if (!preview) throw new Error('legal field missing: ' + path);
    return `<mark class="gap">[À COMPLÉTER · ${esc(path)}]</mark>`;
  }
  return esc(v);
}

/* French typography on the French block's text (never inside tags): a narrow
   no-break space before : ; ? ! » and after «. The prose below already has
   it; this also covers the owner's French values.
   A number and the word after it are joined by a no-break space (3 ans,
   24 h), and «quotes» typed without spaces get them. */
const frTypo = (html) => html.replace(/(^|>)([^<]+)/g, (m, gt, text) =>
  gt + text.replace(/[ \u00a0]+([:;?!»])/g, '\u202f$1').replace(/«[ \u00a0]+/g, '«\u202f')
    .replace(/«(?=\S)/g, '«\u202f').replace(/(\S)»/g, '$1\u202f»')
    .replace(/(\d) (?=\p{L}|%)/gu, '$1\u00a0'));

const UI = {
  fr: { title: 'Mentions légales et confidentialité · Numidea Labs', h1: 'Mentions légales <em>et confidentialité</em>',
        mentions: 'Mentions légales', privacy: 'Confidentialité', back: '← Retour à Numidea Labs', updated: 'Dernière mise à jour',
        skip: 'Aller au contenu', lang: 'Langue', sep: '\u202f: ', and: ' et ',
        desc: 'Éditeur, hébergement, propriété intellectuelle et données personnelles de Numidea Labs.' },
  en: { title: 'Legal notice and privacy · Numidea Labs', h1: 'Legal notice <em>and privacy</em>',
        mentions: 'Legal notice', privacy: 'Privacy', back: '← Back to Numidea Labs', updated: 'Last updated',
        skip: 'Skip to content', lang: 'Language', sep: ': ', and: ' and ',
        desc: 'Publisher, hosting, intellectual property and personal data of Numidea Labs.' },
  ar: { title: 'الإشعار القانوني والخصوصية · Numidea Labs', h1: 'الإشعار القانوني <em>والخصوصية</em>',
        mentions: 'الإشعار القانوني', privacy: 'الخصوصية', back: '→ العودة إلى Numidea Labs', updated: 'آخر تحديث',
        skip: 'انتقل إلى المحتوى', lang: 'اللغة', sep: ': ', and: ' و',
        desc: 'الناشر والاستضافة والملكية الفكرية والبيانات الشخصية لـ Numidea Labs.' },
};

/* The language buttons are named by their endonym, and the name keeps the
   visible text (WCAG 2.5.3): a screen reader with no Arabic voice still says
   which button switches to Arabic. The Arabic one's glyph is drawn
   (scripts/lib/ayn.mjs) and the button carries no lang="ar": typed and
   marked, the letter brought the Arabic face to the French and English
   readings through styles.css's [lang="ar"] rule. */
const LANG_BUTTONS = [
  { l: 'fr', text: 'FR', name: 'Français (FR)' },
  { l: 'en', text: 'EN', name: 'English (EN)' },
  { l: 'ar', text: AYN, name: 'العربية (ع)', drawn: true },
];

/* The two sections, by language. data-sec carries the language-free name so
   a hash can follow the reader to the same section in another language: the
   head script below does it on load, assets/page-i18n.js on a switch. */
export const SECTIONS = {
  mentions: { fr: 'mentions', en: 'mentions-en', ar: 'mentions-ar' },
  privacy: { fr: 'confidentialite', en: 'privacy-en', ar: 'privacy-ar' },
};
const sec = (name, lang) => `id="${SECTIONS[name][lang]}" data-sec="${name}"`;

/* Font families whose licence is confirmed in this repository, in the order
   the page lists them, by licence. These eleven are SIL Open Font License 1.1:
   the licence text for the first six is assets/fonts/OFL.txt; for Archivo and
   Noto Sans JP (hub/'s own subsets, since 56f29c1) it is hub/fonts/OFL.txt,
   with the copyright line each file's name table carries; for VT323, Press
   Start 2P and IBM Plex Mono, the copyright and the OFL licence URL are in
   each font file's name table (workspacehq/fonts/, workspacehq/embed/fonts/),
   and workspacehq/embed/fonts/plex.css names OFL 1.1. */
const OFL_FONTS = ['Cinzel', 'Cinzel Decorative', 'Geist', 'Geist Mono', 'IBM Plex Sans Arabic', 'Syne',
  'Archivo', 'Noto Sans JP', 'VT323', 'Press Start 2P', 'IBM Plex Mono'];
/* Apache License 2.0: Permanent Marker (hub/fonts/permanent-marker-latin.woff2),
   whose name table carries the copyright and "Licensed under the Apache
   License, Version 2.0"; the licence text is hub/fonts/LICENSE-permanent-marker.txt */
const APACHE_FONTS = ['Permanent Marker'];

/* every family a deployed stylesheet, page or script serves from a font file
   (@font-face with a url() source; the local() fallback faces are not served) */
export function servedFonts() {
  const fams = new Set();
  const visit = (rel) => {
    const abs = join(ROOT, rel);
    if (!existsSync(abs)) return;
    if (statSync(abs).isDirectory()) {
      for (const n of readdirSync(abs)) if (!isDeploySkipped(n) && !isDeployPathSkipped(join(rel, n))) visit(join(rel, n));
      return;
    }
    if (!/\.(css|html|js|mjs)$/.test(rel)) return;
    for (const m of readFileSync(abs, 'utf8').matchAll(/@font-face\s*\{([^}]*)\}/g)) {
      const fam = /font-family\s*:\s*(["']?)([^"';}]+)\1/.exec(m[1]);
      if (fam && /url\(/.test(m[1])) fams.add(fam[2].trim());
    }
  };
  DEPLOY.forEach(visit);
  return fams;
}

/* the fonts paragraph lists exactly what the site serves, by licence (OFL,
   then Apache 2.0 when one is served); a family with no confirmed licence is
   a gap like a missing owner field, listed with the OFL ones */
const join_ = (lang, names) => (lang === 'ar' ? names.join(UI.ar.and)
  : names.length > 1 ? names.slice(0, -1).join(', ') + UI[lang].and + names[names.length - 1] : names.join(''));
function fontList(lang, preview, served) {
  const names = OFL_FONTS.filter((f) => served.has(f)).map(esc);
  for (const f of served) if (!OFL_FONTS.includes(f) && !APACHE_FONTS.includes(f)) names.push(val(null, `fonts: licence of "${f}" (OFL_FONTS or APACHE_FONTS in scripts/build-legal.mjs)`, preview));
  return { ofl: join_(lang, names), apache: join_(lang, APACHE_FONTS.filter((f) => served.has(f)).map(esc)) };
}

function body(lang, d, preview, served) {
  // In the Arabic block an owner value (often Latin: an address, a number, a
  // name) sits in right-to-left text: <bdi> keeps its own direction, so
  // "12 rue …" is not reordered.
  const v = (x, p) => {
    const out = val(x, p, preview);
    return lang === 'ar' && x !== null && x !== undefined && x !== false ? `<bdi>${out}</bdi>` : out;
  };
  // a free-text field ({ fr, en, ar }): this language's value, or its gap
  const tr = (x, p) => v(x !== null && typeof x === 'object' ? x[lang] : null, p + '.' + lang);
  // inside an attribute a gap marker would be markup in href=""; preview gets an inert placeholder
  const a = (x, p) => (x === null || x === undefined) && preview ? 'a-completer' : val(x, p, preview);
  const pub = d.publisher, reg = d.registration;
  const hosts = d.hosts.map((h) => {
    const c = d.hostCatalogue[h];
    return `<li><b>${esc(c.name)}</b> — ${v(c.address, 'hostCatalogue.' + h + '.address')} — <a href="${esc(c.site)}" rel="noopener">${esc(c.site.replace(/^https?:\/\//, ''))}</a></li>`;
  }).join('');
  const legalForm = tr(pub.legalForm, 'publisher.legalForm');
  const capital = pub.capital === false ? '' : tr(pub.capital, 'publisher.capital');
  const regLine = reg.number === false ? '' : `${tr(reg.label, 'registration.label')}${UI[lang].sep}${v(reg.number, 'registration.number')}`;
  const ipCc0 = d.ip.licence === 'cc0', ipSet = d.ip.licence === 'cc0' || d.ip.licence === 'reserved';
  const ipGap = ipSet ? '' : v(null, 'ip.licence');
  const retention = tr(d.privacy.retention, 'privacy.retention');
  const anpdp = d.privacy.anpdp === false ? '' : tr(d.privacy.anpdp, 'privacy.anpdp');
  const rights = v(d.privacy.rightsEmail, 'privacy.rightsEmail');
  const rightsHref = a(d.privacy.rightsEmail, 'privacy.rightsEmail');
  const fonts = fontList(lang, preview, served);
  /* The Supabase lead store (off until privacy.supabaseRegion is set and the
     keys in index.html are filled). When it is on, app.js POSTs the name, the
     email, the message and the page language to the store before the mailto
     handoff, so three statements change with it: what the site sends itself,
     who processes the data, and the third-party requests. */
  const supa = d.privacy.supabaseRegion ? `<span dir="ltr">${esc(d.privacy.supabaseRegion)}</span>` : '';
  /* The two campaign facts (privacy.metaAds, privacy.whatsappBusiness): the
     ad section and the ", et les publicités" clause print with metaAds true
     and go with false; null is a gap, marked where the text would stand. The
     WhatsApp Business sentence closes the ad section (it says where a
     conversation started from an ad lands), so it needs both answers; while
     metaAds is unanswered its gap is marked beside the section's. */
  const ads = d.privacy.metaAds, wab = d.privacy.whatsappBusiness;
  const wabGap = () => wab === null ? ' ' + v(null, 'privacy.whatsappBusiness') : '';
  const adSection = (h3, text, business) => ads === false ? '' : `<h3>${h3}</h3><p>${ads === true
    ? text + (wab === true ? ' ' + business : wabGap())
    : v(null, 'privacy.metaAds') + wabGap()}</p>`;
  const adsClause = (text) => ads === true ? text : ads === false ? '' : ' ' + v(null, 'privacy.metaAds');

  if (lang === 'fr') return `
  <section ${sec('mentions', 'fr')} aria-labelledby="mentions-h-fr"><h2 id="mentions-h-fr">Mentions légales</h2>
    <h3>Éditeur</h3>
    <p>${v(pub.name, 'publisher.name')} — ${legalForm}${capital ? `, capital ${capital}` : ''}<br>
    ${v(pub.address, 'publisher.address')}<br>
    <a href="mailto:${a(pub.email, 'publisher.email')}">${v(pub.email, 'publisher.email')}</a> · <span dir="ltr">${v(pub.phone, 'publisher.phone')}</span>${regLine ? `<br>${regLine}` : ''}</p>
    <h3>Directeur de la publication</h3><p>${v(d.director, 'director')}</p>
    <h3>Hébergement</h3><ul>${hosts}</ul>
    <h3>Propriété intellectuelle</h3>
    <p>${ipGap || (ipCc0
      ? 'Le code, les textes, les illustrations et le CV de ce site sont placés dans le domaine public (CC0 1.0).'
      : `Les textes, les illustrations et le CV de ce site appartiennent à ${v(pub.name, 'publisher.name')}\u202f; toute reproduction sans autorisation écrite est interdite.`)}
    Les sites, marques et visuels des clients présentés comme références restent la propriété de leurs titulaires.</p>
    <h3>Polices</h3><p>${fonts.ofl}, sous licence SIL Open Font License 1.1${fonts.apache ? `, et ${fonts.apache}, sous licence Apache 2.0` : ''}, servies depuis ce site.</p>
  </section>
  <section ${sec('privacy', 'fr')} aria-labelledby="privacy-h-fr"><h2 id="privacy-h-fr">Confidentialité</h2>
    <h3>Responsable du traitement</h3><p>${v(pub.name, 'publisher.name')} — pour toute question\u202f: <a href="mailto:${rightsHref}">${rights}</a>.</p>
    <h3>Le formulaire de contact</h3>
    <p>Il demande votre nom, votre e-mail et votre message (qui peut contenir l'estimation préparée avec l'estimateur, et la langue de la page). ${supa
      ? `<strong>Quand vous cliquez sur «\u202fDémarrer un projet\u202f», le site enregistre votre nom, votre e-mail, votre message et la langue de la page dans une base de données Supabase (région ${supa})</strong>, puis ouvre votre messagerie avec un e-mail pré-rempli adressé au studio, et c'est votre messagerie qui l'envoie.`
      : `<strong>Le site ne transmet rien lui-même</strong>\u202f: «\u202fDémarrer un projet\u202f» ouvre votre messagerie avec un e-mail pré-rempli adressé au studio, et c'est votre messagerie qui l'envoie.`} Il est reçu sur une messagerie Google Workspace (Google).</p>
    <p>Si vous écrivez sur WhatsApp, l'échange passe par WhatsApp (Meta).</p>
    ${adSection('Si vous arrivez par une publicité', `Le studio diffuse des publicités sur Facebook et Instagram (Meta). Meta traite les données liées à leur affichage selon sa propre politique\u202f; ce site n'a ni pixel Meta ni traceur publicitaire. Le lien d'une publicité peut contenir un code de campagne (<code>ref</code>, <code>utm_*</code>) et un identifiant de clic ajouté par Meta (<code>fbclid</code>) ou Google (<code>gclid</code>). Le code <code>ref</code> est placé dans le texte pré-rempli des liens WhatsApp dès l'ouverture de la page («\u202f[code]\u202f»). L'e-mail préparé par le formulaire porte une ligne «\u202fSource\u202f: …\u202f» avec ce code, les paramètres <code>utm_*</code> et la seule mention qu'un identifiant de clic était présent, jamais sa valeur. Ces paramètres restent dans l'adresse quand vous passez d'une page du site à l'autre. Ils servent à savoir quelle annonce vous a amené\u202f; le site ne les enregistre nulle part et ils ne partent qu'avec le message que vous envoyez vous-même, et avec l'adresse de la page vue dans la mesure d'audience décrite plus bas.`,
      `Une conversation WhatsApp démarrée depuis une annonce arrive dans l'application WhatsApp Business du studio.`)}
    <h3>Quand vous commandez au comptoir</h3><p>Le bon de commande (<span dir="ltr">N-…</span>) porte les articles, le montant et la devise ; vous l'envoyez avec votre paiement, et avec le nom et le contact que vous choisissez de donner. Par CCP · BaridiMob ou par virement, Algérie Poste ou votre banque font apparaître au studio le nom du titulaire du compte et la référence du paiement. Par PayPal, vous passez sur paypal.com : PayPal traite vos données de paiement (identité, e-mail, moyen de paiement) selon sa propre politique, en responsable distinct, et le site ne voit jamais votre carte ni vos identifiants PayPal ; le studio reçoit de PayPal votre nom, votre e-mail et le montant. Les serveurs du site (Vercel) écrivent dans leurs journaux une trace de chaque commande PayPal : numéro de commande, référence du sac, montant et statut, jamais votre nom, votre e-mail ni votre carte.</p>
    <h3>Parler à Yasser</h3><p>Dans la bible des personnages, la boîte « parler à Yasser » envoie ce que vous tapez (les six derniers échanges au plus, 280 caractères chacun) à l'API d'Anthropic (Anthropic PBC, États-Unis), qui écrit la réplique du personnage. Le site ne garde pas ces échanges ; il utilise votre adresse IP en mémoire, quelques heures au plus, pour limiter le nombre de messages. Anthropic les traite selon ses conditions commerciales et ne s'en sert pas pour entraîner ses modèles. N'y écrivez rien de personnel : pour un projet, utilisez le formulaire ou WhatsApp. Les trois réponses toutes faites n'appellent pas l'API.</p>
    <h3>Pourquoi</h3><p>Répondre à votre demande et préparer un devis (mesures précontractuelles prises à votre demande) ; exécuter une commande et tenir la comptabilité qu'elle impose (le contrat, et nos obligations légales) ; mesurer l'audience avec des cookies seulement si vous l'acceptez (votre consentement), et sinon sans cookie ; protéger le site et les paiements contre les abus (notre intérêt légitime). Rien n'est revendu, et vos données ne servent pas à cibler de la publicité.</p>
    <h3>Combien de temps</h3><p>Demandes : ${retention}. Commandes : les pièces comptables (bon de commande, preuve de paiement, facture) sont gardées le temps que la loi impose. Journaux techniques : la durée fixée par l'hébergeur (Vercel), selon ses propres règles.</p>
    <h3>Qui y a accès</h3><p>Le studio, et les prestataires qui traitent ce que leur service exige :</p>
    <ul>
      <li><b>Vercel Inc.</b> (États-Unis) — héberge le site et ses fonctions (paiement, Yasser) ; journaux de connexion techniques (dont l'adresse IP) et la trace des commandes PayPal ; Vercel Web Analytics, sans cookie.</li>
      <li><b>Google</b> (Google LLC, États-Unis ; Google Ireland Ltd pour l'Europe) — la messagerie Google Workspace qui reçoit vos e-mails ; Google Tag Manager et Google Analytics 4 pour la mesure d'audience décrite plus bas.</li>
      <li><b>Meta</b> (WhatsApp) — vos conversations WhatsApp, si vous l'utilisez${adsClause(', et les publicités')}.</li>
      <li><b>PayPal</b> — le paiement, si vous le choisissez, en responsable distinct.</li>
      <li><b>Anthropic PBC</b> (États-Unis) — les répliques de Yasser, si vous lui parlez.</li>
      <li><b>Algérie Poste</b> ou votre banque — le paiement par CCP · BaridiMob ou par virement.</li>${supa ? `
      <li><b>Supabase</b> — la base de données du formulaire, région ${supa}.</li>` : ''}
    </ul>
    <p>Plusieurs d'entre eux traitent des données hors de l'Algérie et de l'Union européenne, notamment aux États-Unis.</p>
    <h3>Sur votre appareil</h3><p>Sans votre accord, aucun cookie n'est déposé. Le site charge Google Tag Manager (Google LLC) avec tous les signaux de consentement refusés : Google ne reçoit que des signaux anonymes, sans cookie (page vue, heure approximative, type de navigateur), utilisés pour mesurer l'audience de façon agrégée. Si vous acceptez sur la carte « Registre », Google Analytics peut déposer ses cookies de mesure d'audience ; les signaux publicitaires restent refusés dans tous les cas, aucune publicité, aucun profil. Votre réponse est gardée sous <code>numidea.consent</code> ; <a href="#consent">changer d'avis</a>. Vercel Web Analytics compte aussi les visites, sans cookie ni identifiant. ${supa ? "Aucune autre requête vers un service tiers en dehors de l'envoi du formulaire à Supabase décrit plus haut" : 'Aucune autre requête vers un service tiers'}, hormis paypal.com quand vous choisissez d'y payer. Le site garde dans le stockage de votre navigateur : vos préférences (<code>numidea-lang</code>, <code>numidea-theme</code>, <code>numidea-cur</code>, <code>void-theme</code>), votre réponse sur la mesure (<code>numidea.consent</code>), votre progression dans le jeu et les leçons (clés <code>numidea-save</code>, <code>numidea-seals</code>, <code>numidea-lessons-…</code>, <code>numidea-lanterne-…</code>), et le temps de la session le sac du comptoir et le brouillon de l'estimateur (<code>comptoir-bag</code>, <code>numidea-est</code>, <code>numidea-prefill…</code>), ainsi que l'état des démos (WorkspaceHQ : <code>animstage-v3:t</code>, <code>whq3-place</code>). Aucune de ces valeurs ne vous identifie ni ne quitte votre appareil ; vous pouvez les effacer depuis votre navigateur.</p>
    <h3>Vos droits</h3><p>Accès, rectification, effacement, limitation et opposition\u202f: écrivez à <a href="mailto:${rightsHref}">${rights}</a>. Vous pouvez aussi saisir la CNIL (France, <a href="https://www.cnil.fr" rel="noopener">cnil.fr</a>) ou l'ANPDP (Algérie)${anpdp ? ` — ${anpdp}` : ''}.</p>
  </section>`;

  if (lang === 'en') return `
  <section ${sec('mentions', 'en')} aria-labelledby="mentions-h-en"><h2 id="mentions-h-en">Legal notice</h2>
    <h3>Publisher</h3>
    <p>${v(pub.name, 'publisher.name')} — ${legalForm}${capital ? `, share capital ${capital}` : ''}<br>
    ${v(pub.address, 'publisher.address')}<br>
    <a href="mailto:${a(pub.email, 'publisher.email')}">${v(pub.email, 'publisher.email')}</a> · <span dir="ltr">${v(pub.phone, 'publisher.phone')}</span>${regLine ? `<br>${regLine}` : ''}</p>
    <h3>Publication director</h3><p>${v(d.director, 'director')}</p>
    <h3>Hosting</h3><ul>${hosts}</ul>
    <h3>Intellectual property</h3>
    <p>${ipGap || (ipCc0
      ? "This site's code, text, illustrations and CV are dedicated to the public domain (CC0 1.0)."
      : `This site's text, illustrations and CV belong to ${v(pub.name, 'publisher.name')}; reproduction without written permission is prohibited.`)}
    Client sites, brands and visuals shown as references remain the property of their owners.</p>
    <h3>Fonts</h3><p>${fonts.ofl}, under the SIL Open Font License 1.1${fonts.apache ? `, and ${fonts.apache}, under the Apache License 2.0` : ''}, served from this site.</p>
  </section>
  <section ${sec('privacy', 'en')} aria-labelledby="privacy-h-en"><h2 id="privacy-h-en">Privacy</h2>
    <h3>Controller</h3><p>${v(pub.name, 'publisher.name')} — any question: <a href="mailto:${rightsHref}">${rights}</a>.</p>
    <h3>The contact form</h3>
    <p>It asks for your name, your email and your message (which may include the estimate prepared with the estimator, and the page language). ${supa
      ? `<strong>When you click "Start a project", the site stores your name, your email, your message and the page language in a Supabase database (region ${supa})</strong>, then opens your email app with a pre-filled email to the studio, and your email app sends it.`
      : `<strong>The site sends nothing itself</strong>: "Start a project" opens your email app with a pre-filled email to the studio, and your email app sends it.`} It is received in a Google Workspace (Google) mailbox.</p>
    <p>If you write on WhatsApp, the conversation goes through WhatsApp (Meta).</p>
    ${adSection('If you arrive from an ad', `The studio runs ads on Facebook and Instagram (Meta). Meta processes the data tied to showing them under its own policy; this site has no Meta pixel and no advertising tracker. An ad's link may carry a campaign code (<code>ref</code>, <code>utm_*</code>) and a click identifier added by Meta (<code>fbclid</code>) or Google (<code>gclid</code>). The <code>ref</code> code is placed in the pre-filled text of the WhatsApp links as soon as the page opens ("[code]"). The email the form prepares carries a "Source: …" line with that code, the <code>utm_*</code> parameters and only the fact that a click identifier was present, never its value. These parameters stay in the address as you move between the site's pages. They tell the studio which ad brought you; the site stores them nowhere and they leave only with the message you send yourself, and with the address of the page viewed in the audience measurement described below.`,
      `A WhatsApp conversation started from an ad arrives in the studio's WhatsApp Business app.`)}
    <h3>When you order at the counter</h3><p>The order slip (<span dir="ltr">N-…</span>) carries the items, the amount and the currency; you send it with your payment, along with whatever name and contact you choose to give. With CCP · BaridiMob or a bank transfer, Algérie Poste or your bank show the studio the account holder's name and the payment reference. With PayPal you go to paypal.com: PayPal processes your payment data (identity, email, payment method) under its own policy, as a separate controller, and the site never sees your card or your PayPal login; the studio receives your name, your email and the amount from PayPal. The site's servers (Vercel) write a trace of each PayPal order in their logs: order number, bag reference, amount and status, never your name, email or card.</p>
    <h3>Talking to Yasser</h3><p>In the character bible, the "talk to Yasser" box sends what you type (the last six turns at most, 280 characters each) to the Anthropic API (Anthropic PBC, United States), which writes the character's reply. The site does not keep these exchanges; it holds your IP address in memory, a few hours at most, to limit the number of messages. Anthropic processes them under its commercial terms and does not use them to train its models. Don't write anything personal there: for a project, use the form or WhatsApp. The three ready-made answers never call the API.</p>
    <h3>Why</h3><p>To answer your request and prepare a quote (pre-contractual steps taken at your request); to fulfil an order and keep the accounts it requires (the contract, and our legal obligations); to measure the audience with cookies only if you accept (your consent), and otherwise without cookies; to protect the site and payments from abuse (our legitimate interest). Nothing is sold, and your data is not used to target advertising.</p>
    <h3>How long</h3><p>Enquiries: ${retention}. Orders: the accounting records (order slip, proof of payment, invoice) are kept as long as the law requires. Technical logs: as long as the host (Vercel) keeps them, under its own rules.</p>
    <h3>Who has access</h3><p>The studio, and the providers that process what their service needs:</p>
    <ul>
      <li><b>Vercel Inc.</b> (United States) — hosts the site and its functions (payment, Yasser); technical connection logs (including IP addresses) and the PayPal order trace; Vercel Web Analytics, cookieless.</li>
      <li><b>Google</b> (Google LLC, United States; Google Ireland Ltd in Europe) — the Google Workspace mailbox that receives your emails; Google Tag Manager and Google Analytics 4 for the audience measurement described below.</li>
      <li><b>Meta</b> (WhatsApp) — your WhatsApp conversations, if you use it${adsClause(', and the ads')}.</li>
      <li><b>PayPal</b> — the payment, if you choose it, as a separate controller.</li>
      <li><b>Anthropic PBC</b> (United States) — Yasser's replies, if you talk to him.</li>
      <li><b>Algérie Poste</b> or your bank — payment by CCP · BaridiMob or bank transfer.</li>${supa ? `
      <li><b>Supabase</b> — the form's database, region ${supa}.</li>` : ''}
    </ul>
    <p>Several of them process data outside Algeria and the European Union, notably in the United States.</p>
    <h3>On your device</h3><p>Without your consent, no cookies are set. The site loads Google Tag Manager (Google LLC) with every consent signal refused, so Google receives only cookieless, anonymous pings (page viewed, approximate time, browser type) used for aggregate audience measurement. If you accept on the “Register” card, Google Analytics may set its audience measurement cookies; the advertising signals stay refused in every case, no advertising, no profile. Your answer is kept as <code>numidea.consent</code>; <a href="#consent">change your mind</a>. Vercel Web Analytics also counts visits, with no cookie or identifier. ${supa ? 'No other requests to third-party services apart from the form submission to Supabase described above' : 'No other requests to third-party services'}, except paypal.com when you choose to pay there. The site keeps in your browser's storage: your preferences (<code>numidea-lang</code>, <code>numidea-theme</code>, <code>numidea-cur</code>, <code>void-theme</code>), your measurement answer (<code>numidea.consent</code>), your progress in the game and the lessons (keys <code>numidea-save</code>, <code>numidea-seals</code>, <code>numidea-lessons-…</code>, <code>numidea-lanterne-…</code>), and for the session the counter's bag and the estimator's draft (<code>comptoir-bag</code>, <code>numidea-est</code>, <code>numidea-prefill…</code>), plus the demos' state (WorkspaceHQ: <code>animstage-v3:t</code>, <code>whq3-place</code>). None of these identifies you or leaves your device; you can clear them from your browser.</p>
    <h3>Your rights</h3><p>Access, rectification, erasure, restriction and objection: write to <a href="mailto:${rightsHref}">${rights}</a>. You can also complain to the CNIL (France, <a href="https://www.cnil.fr" rel="noopener">cnil.fr</a>) or the ANPDP (Algeria)${anpdp ? ` — ${anpdp}` : ''}.</p>
  </section>`;

  return `
  <section ${sec('mentions', 'ar')} aria-labelledby="mentions-h-ar"><h2 id="mentions-h-ar">الإشعار القانوني</h2>
    <h3>الناشر</h3>
    <p>${v(pub.name, 'publisher.name')} — ${legalForm}${capital ? `، رأس المال ${capital}` : ''}<br>
    ${v(pub.address, 'publisher.address')}<br>
    <a href="mailto:${a(pub.email, 'publisher.email')}" dir="ltr">${v(pub.email, 'publisher.email')}</a> · <span dir="ltr">${v(pub.phone, 'publisher.phone')}</span>${regLine ? `<br>${regLine}` : ''}</p>
    <h3>مدير النشر</h3><p>${v(d.director, 'director')}</p>
    <h3>الاستضافة</h3><ul>${hosts}</ul>
    <h3>الملكية الفكرية</h3>
    <p>${ipGap || (ipCc0
      ? 'شيفرة هذا الموقع ونصوصه ورسومه والسيرة الذاتية مُتاحة في الملك العام (CC0 1.0).'
      : `نصوص هذا الموقع ورسومه والسيرة الذاتية مملوكة لـ ${v(pub.name, 'publisher.name')}؛ يُمنع نسخها دون إذن كتابي.`)}
    مواقع العملاء وعلاماتهم ومرئياتهم المعروضة كمراجع تبقى ملكاً لأصحابها.</p>
    <h3>الخطوط</h3><p>${fonts.ofl}، بترخيص SIL Open Font License 1.1${fonts.apache ? `، و${fonts.apache}، بترخيص Apache License 2.0` : ''}، تُخدَم من هذا الموقع.</p>
  </section>
  <section ${sec('privacy', 'ar')} aria-labelledby="privacy-h-ar"><h2 id="privacy-h-ar">الخصوصية</h2>
    <h3>المسؤول عن المعالجة</h3><p>${v(pub.name, 'publisher.name')} — لأي سؤال: <a href="mailto:${rightsHref}" dir="ltr">${rights}</a>.</p>
    <h3>استمارة الاتصال</h3>
    <p>تطلب اسمك وبريدك الإلكتروني ورسالتك (وقد تتضمّن التقدير المُعدّ بالحاسبة، ولغة الصفحة). ${supa
      ? `<strong>عند النقر على زر «ابدأ مشروعاً»، يحفظ الموقع اسمك وبريدك الإلكتروني ورسالتك ولغة الصفحة في قاعدة بيانات Supabase (المنطقة ${supa})</strong>، ثم يفتح تطبيق بريدك برسالة جاهزة موجّهة إلى الاستوديو، وتطبيق بريدك هو من يُرسلها.`
      : `<strong>الموقع لا يُرسل شيئاً بنفسه</strong>: زر «ابدأ مشروعاً» يفتح تطبيق بريدك برسالة جاهزة موجّهة إلى الاستوديو، وتطبيق بريدك هو من يُرسلها.`} تصل إلى صندوق Google Workspace ‏(Google).</p>
    <p>إن راسلتنا عبر واتساب، فالمحادثة تمرّ عبر واتساب (Meta).</p>
    ${adSection('إن وصلت عبر إعلان', `ينشر الاستوديو إعلانات على Facebook وInstagram ‏(Meta). تعالج Meta البيانات المرتبطة بعرضها وفق سياستها الخاصة، ولا يحتوي هذا الموقع على بكسل Meta ولا على أداة تتبّع إعلانية. قد يحمل رابط الإعلان رمز حملة (<code>ref</code>، <code>utm_*</code>) ومعرّف نقرة تضيفه Meta ‏(<code>fbclid</code>) أو Google ‏(<code>gclid</code>). يُوضع الرمز <code>ref</code> في النص المُعدّ مسبقاً لروابط واتساب منذ فتح الصفحة («[الرمز]»). ويحمل البريد الذي تُعدّه الاستمارة سطر «المصدر: …» فيه هذا الرمز ومعاملات <code>utm_*</code> ومجرّد الإشارة إلى وجود معرّف نقرة، لا قيمته أبداً. وتبقى هذه المعاملات في العنوان حين تنتقل بين صفحات الموقع. الغرض منها معرفة الإعلان الذي أوصلك؛ لا يحفظها الموقع في أي مكان، ولا تخرج إلا مع الرسالة التي ترسلها أنت، ومع عنوان الصفحة المعروضة في قياس الزيارات المذكور أدناه.`,
      `وتصل محادثة واتساب التي تبدأ من إعلان إلى تطبيق WhatsApp Business الخاص بالاستوديو.`)}
    <h3>عند الطلب من المتجر</h3><p>يحمل وصل الطلب (<bdi>N-…</bdi>) المواد والمبلغ والعملة؛ ترسله مع الدفع، ومع الاسم ووسيلة التواصل التي تختار تقديمها. عند الدفع عبر CCP · بريدي موب أو بتحويل بنكي، يظهر للاستوديو اسم صاحب الحساب ومرجع الدفع لدى بريد الجزائر أو بنكك. وعند الدفع عبر PayPal تنتقل إلى <bdi>paypal.com</bdi>: تعالج PayPal بيانات الدفع (الهوية، البريد الإلكتروني، وسيلة الدفع) وفق سياستها بصفتها مسؤولاً مستقلاً، ولا يرى الموقع بطاقتك ولا بيانات دخولك إلى PayPal أبداً؛ ويتلقى الاستوديو من PayPal اسمك وبريدك والمبلغ. وتكتب خوادم الموقع (Vercel) في سجلّاتها أثراً لكل طلب PayPal: رقم الطلب ومرجع الحقيبة والمبلغ والحالة، لا اسمك ولا بريدك ولا بطاقتك أبداً.</p>
    <h3>التحدّث إلى ياسر</h3><p>في كتاب الشخصيات، ترسل خانة «تحدّث إلى ياسر» ما تكتبه (آخر ستة تبادلات على الأكثر، 280 حرفاً لكل منها) إلى واجهة Anthropic البرمجية ‏(Anthropic PBC، الولايات المتحدة)، التي تكتب ردّ الشخصية. لا يحتفظ الموقع بهذه التبادلات؛ ويستعمل عنوان IP الخاص بك في الذاكرة، بضع ساعات على الأكثر، للحدّ من عدد الرسائل. تعالجها Anthropic وفق شروطها التجارية ولا تستعملها لتدريب نماذجها. لا تكتب فيها شيئاً شخصياً: لمشروع، استعمل الاستمارة أو واتساب. والأجوبة الثلاثة الجاهزة لا تستدعي الواجهة البرمجية.</p>
    <h3>لماذا</h3><p>للردّ على طلبك وإعداد عرض سعر (إجراءات سابقة للتعاقد بطلب منك)؛ ولتنفيذ الطلب ومسك المحاسبة التي يفرضها (العقد، والتزاماتنا القانونية)؛ ولقياس الزيارات بملفات تعريف الارتباط فقط إن وافقت (موافقتك)، ودونها في غير ذلك؛ ولحماية الموقع والمدفوعات من الإساءة (مصلحتنا المشروعة). لا يُباع شيء، ولا تُستخدم بياناتك لاستهداف الإعلانات.</p>
    <h3>إلى متى</h3><p>الاستفسارات: ${retention}. الطلبيات: تُحفظ الوثائق المحاسبية (وصل الطلب، إثبات الدفع، الفاتورة) المدة التي يفرضها القانون. السجلّات التقنية: المدة التي يحدّدها المستضيف (Vercel) وفق قواعده.</p>
    <h3>من يطّلع عليها</h3><p>الاستوديو، والمزوّدون الذين يعالجون ما تحتاجه خدمتهم:</p>
    <ul>
      <li><b>Vercel Inc.</b> (الولايات المتحدة) — تستضيف الموقع ووظائفه (الدفع، ياسر)؛ سجلّات الاتصال التقنية (منها عنوان IP) وأثر طلبات PayPal؛ وVercel Web Analytics دون ملفات تعريف ارتباط.</li>
      <li><b>Google</b> ‏(Google LLC، الولايات المتحدة؛ Google Ireland Ltd في أوروبا) — صندوق Google Workspace الذي يستقبل رسائلك؛ وGoogle Tag Manager وGoogle Analytics 4 لقياس الزيارات المذكور أدناه.</li>
      <li><b>Meta</b> (واتساب) — محادثاتك على واتساب إن استعملته${adsClause('، والإعلانات')}.</li>
      <li><b>PayPal</b> — الدفع إن اخترته، بصفتها مسؤولاً مستقلاً.</li>
      <li><b>Anthropic PBC</b> (الولايات المتحدة) — ردود ياسر إن تحدّثت إليه.</li>
      <li><b>بريد الجزائر</b> أو بنكك — الدفع عبر CCP · بريدي موب أو بتحويل بنكي.</li>${supa ? `
      <li><b>Supabase</b> — قاعدة بيانات الاستمارة، المنطقة ${supa}.</li>` : ''}
    </ul>
    <p>يعالج عدد منهم بيانات خارج الجزائر والاتحاد الأوروبي، ولا سيما في الولايات المتحدة.</p>
    <h3>على جهازك</h3><p>دون موافقتك، لا تُخزَّن أي ملفات تعريف ارتباط. يحمّل الموقع Google Tag Manager ‏(Google LLC) مع رفض جميع إشارات الموافقة، فلا تتلقى Google سوى إشارات مجهولة بلا ملفات تعريف ارتباط (الصفحة المعروضة، الوقت التقريبي، نوع المتصفّح) تُستخدم لقياس الزيارات بشكل إجمالي. إن وافقت على بطاقة «السجل»، يمكن لـ Google Analytics تخزين ملفات تعريف الارتباط الخاصة بقياس الجمهور؛ وتبقى إشارات الإعلانات مرفوضة في كل الأحوال، لا إعلانات ولا ملف شخصي. يُحفظ جوابك باسم <code>numidea.consent</code>؛ <a href="#consent">غيّر رأيك</a>. ويعدّ Vercel Web Analytics الزيارات أيضاً، دون ملفات تعريف ارتباط ولا معرّف. ${supa ? 'ولا طلبات أخرى إلى خدمات خارجية سوى إرسال الاستمارة إلى Supabase المذكور أعلاه' : 'ولا طلبات أخرى إلى خدمات خارجية'}، باستثناء <bdi>paypal.com</bdi> حين تختار الدفع هناك. يحفظ الموقع في تخزين متصفّحك: تفضيلاتك (<code>numidea-lang</code>، <code>numidea-theme</code>، <code>numidea-cur</code>، <code>void-theme</code>)، وجوابك عن القياس (<code>numidea.consent</code>)، وتقدّمك في اللعبة والدروس (المفاتيح <code>numidea-save</code>، <code>numidea-seals</code>، <code>numidea-lessons-…</code>، <code>numidea-lanterne-…</code>)، وطوال الجلسة حقيبة المتجر ومسودة المقدّر (<code>comptoir-bag</code>، <code>numidea-est</code>، <code>numidea-prefill…</code>)، وحالة العروض التجريبية (WorkspaceHQ: <code>animstage-v3:t</code>، <code>whq3-place</code>). لا شيء منها يُعرّف بك أو يغادر جهازك، ويمكنك حذفها من متصفّحك.</p>
    <h3>حقوقك</h3><p>الاطّلاع والتصحيح والمحو والتقييد والاعتراض: راسل <a href="mailto:${rightsHref}" dir="ltr">${rights}</a>. ويمكنك أيضاً تقديم شكوى إلى CNIL (فرنسا، <a href="https://www.cnil.fr" rel="noopener">cnil.fr</a>) أو ANPDP (الجزائر)${anpdp ? ` — ${anpdp}` : ''}.</p>
  </section>`;
}

export function renderLegal(data = LEGAL, { preview = false } = {}) {
  const st = stamp();
  const dict = Object.fromEntries(Object.entries(UI).map(([l, u]) => [l, { 'ui.title': u.title, 'ui.desc': u.desc, 'ui.skip': u.skip, 'ui.lang': u.lang }]));
  const updated = data.lastUpdated === null ? val(null, 'lastUpdated', preview) : esc(data.lastUpdated);
  const served = servedFonts();
  const blocks = LANGS.map((l) => {
    const block = `
<div class="lg" lang="${l}"${l === 'ar' ? ' dir="rtl"' : ''}>
  <h1>${UI[l].h1}</h1>
  <nav class="lg-toc" aria-label="${esc(UI[l].mentions)} · ${esc(UI[l].privacy)}"><a href="#${SECTIONS.mentions[l]}">${esc(UI[l].mentions)}</a><a href="#${SECTIONS.privacy[l]}">${esc(UI[l].privacy)}</a></nav>
  ${body(l, data, preview, served).trim()}
  <p class="lg-upd">${esc(UI[l].updated)}${UI[l].sep}<span dir="ltr">${updated}</span></p>
  <a class="lg-back" href="../">${esc(UI[l].back)}</a>
</div>`;
    return l === 'fr' ? frTypo(block) : block;
  }).join('\n');
  // the policy meta after the viewport meta, hashing the head script (scripts/lib/csp.mjs)
  return withCsp(withGtag(`<!DOCTYPE html>
<html lang="fr" dir="ltr" data-theme="arcanum">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>${esc(UI.fr.title)}</title>
<meta name="description" content="${esc(UI.fr.desc)}">
<meta name="theme-color" content="#211E1B">
<meta property="og:url" content="${BASE}legal/">
<meta property="og:title" content="${esc(UI.fr.title)}">
<meta property="og:description" content="${esc(UI.fr.desc)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Numidea Labs">
<meta property="og:locale" content="fr_FR">
<meta property="og:image" content="${BASE}assets/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${BASE}assets/og.jpg">
${preview ? '<meta name="robots" content="noindex">\n' : ''}<link rel="alternate" hreflang="fr" href="${BASE}legal/">
<link rel="alternate" hreflang="en" href="${BASE}legal/?lang=en">
<link rel="alternate" hreflang="ar" href="${BASE}legal/?lang=ar">
<link rel="alternate" hreflang="x-default" href="${BASE}legal/">
<link rel="icon" type="image/svg+xml" href="../assets/favicon.svg">
<link rel="apple-touch-icon" href="../assets/apple-touch-icon.png">
<!-- GENERATED by scripts/build-legal.mjs from scripts/legal-data.mjs. Edit the data, then: npm run build -->
<script>(function(){var d=document.documentElement,T=${JSON.stringify(THEMES)},V=${JSON.stringify(VOID)},L=['fr','en','ar'],th='arcanum',l='fr',q=null;
try{q=(new URLSearchParams(location.search).get('lang')||'').toLowerCase()||null;}catch(e){}
var st=null;try{st=localStorage.getItem('numidea-theme');l=localStorage.getItem('numidea-lang')||l;}catch(e){}
if(q&&L.indexOf(q)!==-1)l=q;if(L.indexOf(l)===-1)l='fr';
if(T.indexOf(st)!==-1)th=st;else if(/^(noir|mono|altneon|engineering)$/.test(st)){try{localStorage.setItem('numidea-theme',th);}catch(e){}}else{try{if(matchMedia('(prefers-color-scheme: light)').matches)th='daylight';}catch(e){}}
d.setAttribute('data-theme',th);var b=document.querySelector('meta[name="theme-color"]');if(b)b.setAttribute('content',V[th]);d.lang=l;d.dir=l==='ar'?'rtl':'ltr';
var h='${BASE}legal/',c=document.createElement('link');c.rel='canonical';c.href=q===l&&l!=='fr'?h+'?lang='+l:h;document.head.appendChild(c);
if(c.href!==h){var m=function(p,v){var e=document.querySelector('meta[property="og:'+p+'"]');if(e)e.setAttribute('content',v);};m('url',c.href);m('locale',l==='ar'?'ar_DZ':'en_US');}
var S=${JSON.stringify(SECTIONS)},x=location.hash.slice(1),k,j;
for(k in S)for(j in S[k])if(S[k][j]===x&&S[k][l]!==x)history.replaceState(null,'','#'+S[k][l]);})();</script>
<link rel="preload" as="font" type="font/woff2" crossorigin href="../assets/fonts/geist-latin.woff2">
<link rel="stylesheet" href="../assets/fonts.css?v=${st}">
<link rel="stylesheet" href="../assets/themes.css?v=${st}">
<link rel="stylesheet" href="../assets/styles.css?v=${st}">
<style>
  .lg-page{max-width:46rem;margin:0 auto;padding:calc(var(--s-8) + env(safe-area-inset-top)) var(--gutter) var(--s-9)}
  .lg-top{display:flex;align-items:center;justify-content:space-between;gap:var(--s-4);margin-bottom:var(--s-7)}
  .lg{display:none}
  html[lang="fr"] .lg[lang="fr"],html[lang="en"] .lg[lang="en"],html[lang="ar"] .lg[lang="ar"]{display:block}
  .lg h1{font-family:var(--font-display);font-weight:600;font-size:clamp(30px,4vw,44px);line-height:1.1;color:var(--ice);margin-bottom:var(--s-5)}
  .lg h1 em{font-style:normal;color:var(--crimson-text)}
  .lg[lang="ar"] h1,.lg[lang="ar"] h2{font-family:var(--font-ar-display)}
  .lg-toc{display:flex;flex-wrap:wrap;gap:var(--s-3);margin-bottom:var(--s-7)}
  .lg-toc a{font-family:var(--font-mono);font-size:var(--t-label,11px);letter-spacing:.14em;text-transform:uppercase;color:var(--teal-text);
    border:1px solid var(--hairline-2);border-radius:var(--r-sm);padding:10px 14px;text-decoration:none}
  .lg[lang="ar"] .lg-toc a{font-family:var(--font-ar-body);letter-spacing:0;text-transform:none;font-size:14px}
  .lg h2{font-family:var(--font-display);font-weight:600;font-size:26px;color:var(--ice);margin:var(--s-7) 0 var(--s-4);scroll-margin-top:24px}
  .lg h3{font-size:16px;font-weight:600;color:var(--ice);margin:var(--s-5) 0 6px}
  .lg p,.lg li{color:var(--body-strong);font-size:15px;line-height:1.7}
  .lg ul{padding-inline-start:1.2em}
  .lg a{color:var(--teal-text)}
  .lg code{font-family:var(--font-mono);font-size:.9em;color:var(--ice)}
  .lg .gap{background:color-mix(in srgb,var(--crimson) 25%,transparent);color:var(--ice);padding:0 4px;border-radius:4px;font-family:var(--font-mono);font-size:.85em}
  .lg-upd{margin-top:var(--s-7);color:var(--muted)!important;font-size:13px!important}
  .lg-back{display:inline-block;margin-top:var(--s-5);font-family:var(--font-mono);font-size:13px;color:var(--muted)}
</style>
</head>
<body>
<a class="skip" href="#lg-main" data-i18n="ui.skip">${esc(UI.fr.skip)}</a>
<div class="lg-page">
  <header class="lg-top">
    <a class="logo" href="../" aria-label="Numidea Labs">${LOCKUP}</a>
    <div class="lang" role="group" aria-label="${esc(UI.fr.lang)}" data-i18n-aria="ui.lang">
      ${LANG_BUTTONS.map((b) => `<button type="button" data-lang="${b.l}" aria-pressed="${b.l === 'fr'}"${b.drawn ? '' : ` lang="${b.l}"`} aria-label="${esc(b.name)}">${b.text}</button>`).join('\n      ')}
    </div>
  </header>
  <main id="lg-main" tabindex="-1">${blocks}
  </main>
</div>
<script type="application/json" id="i18n">${JSON.stringify(dict).replace(/</g, '\\u003c')}</script>
<script src="../assets/page-i18n.js?v=${st}" defer></script>
<script src="../assets/carry.js?v=${st}" defer></script>
</body>
</html>
`), 'page');
}

/* the links index.html carries once the page is published; the French text
   is I18N.fr's, as build-fr.mjs bakes every other data-i18n node */
const FR = loadDicts().fr;
export const MARKERS = {
  footer: { html: `<a href="legal/#mentions" data-i18n="footer.legal">${toMarkup(FR['footer.legal'])}</a><a href="legal/#confidentialite" data-i18n="footer.privacy">${toMarkup(FR['footer.privacy'])}</a>` },
  form: { html: ` <a href="legal/#confidentialite" data-i18n="footer.privacy">${toMarkup(FR['footer.privacy'])}</a>` },
};
/* Each marker pair must be in index.html exactly once: without it the page
   would publish with nothing linking to it, and every gate would still pass. */
export function markerRegions(html, published) {
  let out = html;
  for (const [name, m] of Object.entries(MARKERS)) {
    const re = new RegExp(`(<!-- LEGAL:${name} -->)[\\s\\S]*?(<!-- /LEGAL:${name} -->)`, 'g');
    const n = (out.match(re) || []).length;
    if (n !== 1) throw new Error(`index.html must hold the <!-- LEGAL:${name} --> … <!-- /LEGAL:${name} --> markers exactly once (found ${n})`);
    out = out.replace(re, (_, open, close) => open + (published ? m.html : '') + close);
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const gaps = missing();
  const complete = gaps.length === 0;
  const idxPath = join(ROOT, 'index.html');
  const outPath = join(ROOT, 'legal/index.html');
  if (process.argv.includes('--preview')) {
    mkdirSync(join(ROOT, 'legal-preview'), { recursive: true });
    writeFileSync(join(ROOT, 'legal-preview/index.html'), renderLegal(LEGAL, { preview: true }));
    console.log(`✓ legal-preview/index.html (${gaps.length} gaps marked; git-ignored, never deployed)`);
    process.exit(0);
  }
  const wantIdx = markerRegions(readFileSync(idxPath, 'utf8'), complete);
  if (process.argv.includes('--check')) {
    const okIdx = readFileSync(idxPath, 'utf8') === wantIdx;
    const okPage = complete ? existsSync(outPath) && readFileSync(outPath, 'utf8') === renderLegal() : !existsSync(outPath);
    console.log(okIdx && okPage ? '✓ legal page and links match scripts/legal-data.mjs' : '✗ legal page or links out of step with scripts/legal-data.mjs (run: npm run build)');
    process.exit(okIdx && okPage ? 0 : 1);
  }
  writeFileSync(idxPath, wantIdx);
  if (complete) {
    mkdirSync(join(ROOT, 'legal'), { recursive: true });
    writeFileSync(outPath, renderLegal());
    console.log('✓ legal/index.html published; footer and form link to it');
  } else {
    const fields = new Set(gaps.map((g) => g.replace(/\.(fr|en|ar)$/, ''))).size;
    console.log(`· legal page not published: ${fields} owner fields missing in scripts/legal-data.mjs (${gaps.length} values, counting each language)`);
    console.log('  ' + gaps.join(', '));
  }
}
