/**
 * The Studio's sheets, page by page (2026-11-30, the split).
 *
 * hub/style.css was one 414 kB sheet that every Studio page loaded whole. It is
 * now the shell (the tokens and kit, the type, the nav, the footer, the command
 * bar, the sting, and every rule two kinds of page share) plus four pieces in
 * hub/css/, each loaded only by the pages that use it, right after style.css and
 * before the page's own sheets, so the cascade keeps the order the one sheet had.
 *
 * This file is the map. scripts/build-hub.mjs and scripts/lib/lanterne.mjs write
 * the links from it; scripts/check.mjs fails when a built page links other pieces
 * than the map gives it, or a page shows a class that only a piece it does not
 * load can style. To move a rule, move it between the files; to give a page a
 * piece, add it here and rebuild (npm run build).
 */
export const PIECES = {
  studio: 'css/studio.css',         // the Studio's own page: screens 01 to 13, the cases, the doors, the estimator
  monde: 'css/monde.css',           // Le monde and La fabrique: the codex, the dossiers, the motion line, the making page
  manuel: 'css/manuel.css',         // the Librairie: the atlases, the lessons, the console, the radio, the night round, the courses
  'web3-labs': 'css/web3-labs.css', // the labs of the web3 course in nine modules (hub/web3x.js)
};

/* page (under hub/, French address) → its pieces, in load order */
export const PAGES = {
  'index.html': ['studio'],
  'monde.html': ['monde'],
  'fabrique.html': ['monde'],
  'histoire.html': [],
  'banque.html': ['monde'],
  'lanterne/web3-modules.html': ['manuel', 'web3-labs'],
  'lanterne/*': ['manuel'],
};

export const piecesFor = (page) => PAGES[page] ?? (page.startsWith('lanterne/') ? PAGES['lanterne/*'] : null);

/* the <link>s that replace style.css's own: style.css, then the page's pieces; prefix is the way back up to hub/ */
export const sheetLinks = (page, prefix = '') => {
  const p = piecesFor(page);
  if (!p) throw new Error(`scripts/lib/studio-sheets.mjs: no pieces for hub/${page} (add it to PAGES)`);
  return ['style.css', ...p.map((k) => PIECES[k])].map((h) => `<link rel="stylesheet" href="${prefix}${h}?v={{stamp}}">`).join('\n');
};
