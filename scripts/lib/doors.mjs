/* The site's doors, dressed (2026-12-04, thread "navbar for all ages", round two, step 2).
 *
 * The home (index.html) draws its five doors' pictures once (#di-* symbols in the header) and carries the phone
 * tabs (.m-tabs) under its own markup. The Studio and the Lanterne are written by build-hub.mjs from templates whose
 * bar is the same five doors (.cmd-bar .cmd-slab, data-i18n="door.<key>.label"); dress() gives every such page, in
 * every language, the same three things from that bar, so the doors stay one list per page:
 *   - each slab and each Menu door its picture (shown from 1500px on the bar, always in the Menu: style.css);
 *   - the phone tabs, the bar's five doors at the thumb under 680px, the lit door marked as on the bar;
 *   - the pictures' symbols, once, at the top of the body.
 * A page with no .cmd-bar (an embed, a case fragment) is left as it is. */
export const ICON = { travaux: 'work', tarifs: 'price', lanterne: 'lamp', atelier: 'pen', bible: 'book', contact: 'chat' };
export const SPRITE = '<svg class="di-sprite" aria-hidden="true" focusable="false"><symbol id="di-work" viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="15" rx="1"/><path d="M3 9h18M6 6.8h.01M8.5 6.8h.01"/></symbol><symbol id="di-price" viewBox="0 0 24 24"><path d="M3.5 12.5 12 4h7.5v7.5L11 20Z"/><circle cx="15.5" cy="8" r="1.4"/></symbol><symbol id="di-lamp" viewBox="0 0 24 24"><path d="M9.5 2.5h5M12 2.5V5M7.5 5h9l-1.2 13H8.7Z"/><path d="M12 9.5c1.3 1.2 1.3 2.8 0 4-1.3-1.2-1.3-2.8 0-4Z"/><path d="M8 21h8"/></symbol><symbol id="di-pen" viewBox="0 0 24 24"><path d="M15 4.5 19.5 9 9 19.5H4.5V15Z"/><path d="m12.5 7 4.5 4.5"/></symbol><symbol id="di-book" viewBox="0 0 24 24"><path d="M4 5.5c3-1.3 5.7-1 8 1 2.3-2 5-2.3 8-1v13c-3-1.3-5.7-1-8 1-2.3-2-5-2.3-8-1Z"/><path d="M12 6.5v13"/></symbol><symbol id="di-chat" viewBox="0 0 24 24"><path d="M4 5h16v11H10l-5 4v-4H4Z"/><path d="M8 10.5h.01M12 10.5h.01M16 10.5h.01"/></symbol></svg>';
export const icon = (key) => `<svg class="di" aria-hidden="true" focusable="false"><use href="#di-${ICON[key]}"/></svg>`;
const JUMP_I = '<svg class="jump-i" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg>';
export const JUMP_BTN = `<button type="button" class="jump-btn js-only" data-jump aria-keyshortcuts="Control+K Meta+K">${JUMP_I}<span class="jump-btn__w" data-i18n="door.search"></span><kbd class="jump-btn__k" aria-hidden="true">Ctrl K</kbd></button>`;
export const JUMP_ROW = `<button type="button" class="jump-row js-only" data-jump>${JUMP_I}<span data-i18n="door.searchRow"></span></button>`;
/* the tab's word: the short names where the door's own is long (« La Lanterne », « L'Atelier ») */
const TABWORD = { lanterne: 'door.tabLanterne', atelier: 'door.tabAtelier' };

export function dress(html) {
  if (!/class="[^"]*\bcmd-bar\b/.test(html) || html.includes('class="m-tabs')) return html;
  const doors = [];
  // the bar's slabs: their picture before the word (the word moves into a span the build fills)
  html = html.replace(/<a class="cmd-slab" href="([^"]*)"((?: aria-current="[^"]*")?) data-i18n="door\.([a-z]+)\.label"><\/a>/g, (all, href, cur, key) => {
    if (!ICON[key]) return all;
    if (doors.length < 5) doors.push({ href, cur, key });
    return `<a class="cmd-slab" href="${href}"${cur}>${icon(key)}<span data-i18n="door.${key}.label"></span></a>`;
  });
  if (doors.length !== 5) return html;
  // the Menu's doors (the Studio's sheet, the Lanterne's dialog): the picture first
  html = html.replace(/(<a class="(?:st-menu__door|menu__door)" href="[^"]*"(?: aria-current="[^"]*")?>)(<span data-i18n="door\.([a-z]+)\.label"><\/span>)/g,
    (all, open, word, key) => (ICON[key] ? open + icon(key) + word : all));
  const tabs = `<!-- the phone tabs: this page's five doors at the thumb (scripts/lib/doors.mjs) -->
<nav class="m-tabs" data-i18n-aria="door.tabAria">${doors.map(({ href, cur, key }) =>
    `<a class="m-tab${key === 'contact' ? ' m-tab--go' : ''}" href="${href}"${cur}>${icon(key)}<span data-i18n="${TABWORD[key] || `door.${key}.label`}"></span></a>`).join('')}</nav>
`;
  // « Chercher » (2026-12-05, step 3): after the bar, the jump list's button (Ctrl/⌘K anywhere: assets/carry.js), and the
  // same as the first row of the Menu, under its top bar (the Studio's sheet, the Lanterne's dialog)
  html = html.replace(/(<nav class="[^"]*\bcmd-bar\b[^"]*"[^>]*>[\s\S]*?<\/nav>)/, (bar) => `${bar}\n    ${JUMP_BTN}`);
  html = html.replace(/(<div class="(?:st-menu__top|menu__top)">[\s\S]*?<\/div>)/, (top) => `${top}\n    ${JUMP_ROW}`);
  html = html.replace(/<body([^>]*)>\n?/, (b) => `${b}${SPRITE}\n`);
  return html.replace(/<\/body>/, `${tabs}</body>`);
}
