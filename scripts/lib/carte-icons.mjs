/**
 * La Carte's item icons (owner, 2026-12-22, pinned on the inventory: « icons for each »): one drawing per place, one
 * set. Every pin of carte/registry.json names its own (`icon`); scripts/build-carte.mjs writes it inline into the
 * inventory, and carte.js clones it into the city's dossier with the link.
 *
 * The house rules of the set: a 32 x 32 box, a 1.5 ink outline (carte.css .ct-ico), flat fills from the map's own
 * inks, no gradient, no text beyond a digit. The default fill is paper; r = brick red, a = amber, t = teal,
 * k = solid ink, n = no fill (a line). An object says what the place is, not what kind of page it is.
 */
export const ICONS = {
  /* Le QG */
  home: '<path d="M5 14v13h22V14"/><path class="r" d="M3 15 16 4l13 11-3 2.5L16 9 6 17.5Z"/><path class="k" d="M13 27v-7h6v7Z"/><path class="a" d="M21 18h3.5v4H21ZM7.5 18H11v4H7.5Z"/>',
  tag: '<path class="r" d="M4 17 16.5 4.5H27V15L14.5 27.5Z"/><circle cx="22.3" cy="9.2" r="2"/><path class="n p" d="m11 16.5 4.5 4.5M14.5 13l4.5 4.5"/>',
  stall: '<path d="M6 14v13h20V14"/><path class="k" d="M6 20h20v3H6Z"/><path class="r" d="M5 5h22l2 7.5H3Z"/><path d="M10.5 5h5.5v7.5H9ZM21.5 5H27l2 7.5h-6Z"/><path class="n" d="M3 12.5q2.9 4 6 0 3.3 4 7 0 3.7 4 7 0 3.1 4 6 0"/>',
  bench: '<path class="a" d="m6 23.5 1.5-5L21 5l4 4L11.5 22.5Z"/><path class="r" d="m18.5 7.5 4 4L25 9l-4-4Z"/><path class="k" d="m6 23.5.8-2.7 2 2Z"/><path d="M4 26h24v3H4Z"/><path class="n" d="M9 26v1.3M13 26v1.3M17 26v1.3M21 26v1.3M25 26v1.3"/>',
  screens: '<path class="t" d="M10 4h18v14H10Z"/><path d="M4 10h19v17H4Z"/><path class="r" d="M4 10h19v4.5H4Z"/><path class="a" d="M7 18h6v6H7Z"/><path class="n" d="M16 18.5h4M16 21.5h4M16 24h2.5"/>',
  method: '<path class="n" d="M8.5 23.5 16 9l7.5 14.5Z"/><circle class="r" cx="16" cy="8.5" r="4.5"/><path class="a" d="M4 19.5h8.5V28H4Z"/><path class="t" d="M23.8 18.5 29 28H18.6Z"/>',
  clim: '<path d="M3.5 5h25v11h-25Z"/><path class="t" d="M6.5 11.5h19V16h-19Z"/><circle class="r" cx="24" cy="8.3" r="1.3"/><path class="n" d="M9 19.5q-3 3 0 5.5t0 3.5M16 19.5q-3 3 0 5.5t0 3.5M23 19.5q-3 3 0 5.5t0 3.5"/>',
  suitcase: '<path class="n" d="M12 9V4.5h8V9"/><path class="t" d="M4 9h24v17H4Z"/><path class="k" d="M8 26h3v2.5H8ZM21 26h3v2.5h-3Z"/><path d="m9 19 13.5-6-4 9.5-2.7-3.2Z"/><path class="n" d="m15.8 19.3 6.7-6.3"/>',
  swatches: '<path class="t" d="m13 25 7.5-20 7 2.7-7.4 20Z"/><path class="a" d="M10.5 25V4H18v21Z"/><path class="r" d="m9 27 -5.5-19.5 7-2L16 25Z"/><circle cx="11.8" cy="22.8" r="1.7"/>',
  contact: '<path d="M4 4h24v24H4Z"/><path class="r" d="M7 7h5v5H7ZM20 20h5v5h-5Z"/><path class="a" d="M13.5 7h5v5h-5ZM7 20h5v5H7Z"/><path class="t" d="M20 7h5v5h-5ZM13.5 13.5h5v5h-5Z"/><path class="k" d="M7 13.5h5v5H7ZM20 13.5h5v5h-5ZM13.5 20h5v5h-5Z"/>',
  beam: '<path class="r" d="M3.5 9 9 5h19.5L23 9Z"/><path d="M3.5 9H23v4.5H3.5ZM3.5 22H23v4.5H3.5Z"/><path class="a" d="M10.5 13.5H16V22h-5.5Z"/><path class="r" d="m23 9 5.5-4v4.5L23 13.5ZM23 22l5.5-4v4.5L23 26.5Z"/><path class="n" d="M16 18h12.5"/>',
  horn: '<path class="k" d="M8 19h5l1.5 8.5h-4Z"/><path class="r" d="M4 12h8v8H4Z"/><path d="M12 12 24 5.5v21L12 20Z"/><path class="a" d="M24 12.5q4 0 4 3.5t-4 3.5Z"/><path class="n" d="M16 14v4"/>',
  letter: '<path d="M3.5 7h25v18.5h-25Z"/><path class="n" d="m3.5 7.5 12.5 10 12.5-10M3.5 25l8.5-9.5M28.5 25 20 15.5"/><circle class="r" cx="16" cy="18" r="4"/><path class="n p" d="M14.5 18h3M16 16.5v3"/>',
  /* Le Vestiaire */
  pack: '<path class="n" d="M12.5 7V3.5h7V7"/><path class="r" d="M7 28V12q0-6 9-6t9 6v16Z"/><path class="a" d="M10 17h12v8H10Z"/><path class="n" d="M10 20.5h12M16 20.5v2"/><path class="k" d="M4 17h3v8H4ZM25 17h3v8h-3Z"/><path class="n p" d="M12 11.5h8"/>',
  tee: '<path d="m11 5-8 5 3 6 3-1.5V28h14V14.5l3 1.5 3-6-8-5q-1 4-5 4t-5-4Z"/><path class="r" d="m16 14 1.5 3 3.3.5-2.4 2.3.6 3.2-3-1.5-3 1.5.6-3.2-2.4-2.3 3.3-.5Z"/>',
  /* La Logithèque */
  board: '<path d="M3.5 5h25v18h-25Z"/><path class="k" d="M3.5 5h7v18h-7Z"/><path class="r" d="M13.5 15.5H17V20h-3.5Z"/><path class="a" d="M18.5 11H22v9h-3.5Z"/><path class="t" d="M23.5 8.5h2.5V20h-2.5Z"/><path class="n p" d="M5.5 9h3M5.5 12h3M5.5 15h3"/><path class="n" d="M16 23v4M10.5 28h11"/>',
  toolbox: '<path class="n" d="M11 11V6h10v5"/><path class="r" d="M3.5 11h25v16h-25Z"/><path class="k" d="M3.5 16.5h25V19h-25Z"/><path class="a" d="M13 15h6v6h-6Z"/>',
  lantern: '<path class="n" d="M12 5.5q0-3 4-3t4 3"/><path class="k" d="M10 6h12l1.5 4h-15Z"/><path class="a" d="M9.5 10h13L21 25H11Z"/><path class="r" d="M16 13q4 4 0 8.5-4-4.5 0-8.5Z"/><path class="k" d="M8.5 25h15v3.5h-15Z"/>',
  nightclass: '<path class="t" d="M3.5 4h25v17h-25Z"/><path class="a" d="M12.5 7.5a5.5 5.5 0 1 0 5 8.2 5 5 0 0 1-5-8.2Z"/><path class="n p" d="M20.5 9.5h5M20.5 13h5"/><path class="n" d="m9 21-3 7.5M23 21l3 7.5"/><path class="r" d="M12 21h6v2.3h-6Z"/>',
  stamp: '<path class="r" d="M12 4.5q4-2.5 8 0 1.5 3.5-1.5 8V17h-5v-4.5q-3-4.5-1.5-8Z"/><path class="k" d="M7 17h18v5H7Z"/><path class="n" d="M5 27.5h4M12 27.5h8M23 27.5h4"/>',
  cube: '<path class="a" d="M16 3.5 27.5 10 16 16.5 4.5 10Z"/><path class="r" d="M4.5 10 16 16.5v12.5L4.5 22.5Z"/><path d="M27.5 10 16 16.5v12.5l11.5-6.5Z"/>',
  phonelock: '<path class="k" d="M8 3h16v26H8Z"/><path d="M10.5 6.5h11v17h-11Z"/><path class="n" d="M13.5 14v-2q0-2.5 2.5-2.5t2.5 2.5v2"/><path class="r" d="M12 14h8v6.5h-8Z"/><path class="n p" d="M15 26.3h2"/>',
  chain: '<path class="a" d="M3.5 11.5h10v9h-10Z"/><path class="r" d="M18.5 3.5h10v9h-10Z"/><path class="t" d="M18.5 19.5h10v9h-10Z"/><path class="n" d="m13.5 14 5-4M13.5 18l5 4M23.5 12.5v7"/>',
  globecoin: '<circle class="t" cx="14" cy="14" r="10.5"/><path class="n p" d="M4 14h20M14 3.5q-6.5 10.5 0 21M14 3.5q6.5 10.5 0 21"/><circle class="a" cx="23" cy="23" r="6"/><path class="n" d="M23 20v6M21 21.5h3q1.5 0 1.5 1.5T24 24.5h-3"/>',
  bank: '<path class="r" d="M3.5 11.5 16 4l12.5 7.5V14h-25Z"/><path d="M6 14h4v10H6ZM14 14h4v10h-4ZM22 14h4v10h-4Z"/><path class="k" d="M3.5 24h25v4h-25Z"/><circle class="a" cx="16" cy="10" r="1.8"/>',
  cardhook: '<path class="t" d="M3.5 16h18v12.5h-18Z"/><path class="k" d="M3.5 19h18v3h-18Z"/><path class="a" d="M6.5 24.5H11v1.5H6.5Z"/><path class="n" d="M24.5 6v5.5q0 4.5-4.5 4.5t-4.5-4v-2l-2.5 2.5"/><circle class="r" cx="24.5" cy="4.5" r="2"/>',
  signpost: '<path class="k" d="M14.5 3h3v26h-3Z"/><path class="r" d="M6 6h17l4.5 3.8L23 13.5H6Z"/><path class="a" d="M26 15.5H9.5L5 19.3 9.5 23H26Z"/><path class="n" d="M9 29h14"/>',
  scales: '<path class="n" d="M16 5v21M6 9h20M6 9 2.5 18M6 9l3.5 9M26 9l-3.5 9M26 9l3.5 9"/><path class="r" d="M2.5 18h7q0 4-3.5 4t-3.5-4Z"/><path class="a" d="M22.5 18h7q0 4-3.5 4t-3.5-4Z"/><circle class="a" cx="16" cy="5.5" r="2.2"/><path class="k" d="M10 26h12v2.5H10Z"/>',
  appbag: '<path class="n" d="M11 11V8q0-4.5 5-4.5T21 8v3"/><path d="M5 10h22l1.5 18h-25Z"/><path class="r" d="M10 14.5h5v5h-5Z"/><path class="a" d="M17 14.5h5v5h-5Z"/><path class="t" d="M10 21h5v4.5h-5Z"/><path class="n" d="M19.5 21v4.5M17.2 23.3h4.6"/>',
  /* L'Arcade */
  sleuth: '<path class="k" d="m19 21 3-3 7 7-3 3Z"/><circle class="t" cx="13" cy="13" r="9.5"/><path class="a" d="M13.5 7a6 6 0 1 0 5.5 9 5.5 5.5 0 0 1-5.5-9Z"/>',
  departure: '<path class="a" d="M4 8.5h9.5V17H4Z"/><path class="n" d="M8.7 8.5V12M20.5 6.5H24l2.5 14"/><path class="r" d="M3.5 17h11.5l1.5 5h5l3-7 3 6.5-2.5 3H4.5q-2.5-4-1-7.5Z"/><circle cx="8.5" cy="25" r="3.5"/><circle cx="24.5" cy="25" r="3.5"/>',
  cartridge: '<path class="k" d="M5 4h22v19h-3v5H8v-5H5Z"/><path class="a" d="M8.5 7.5h15v11h-15Z"/><path class="n" d="M14 10h-2.5v6H14ZM18 10.8l1.5-.8v6"/><path class="n p" d="M12 24v4M16 24v4M20 24v4"/>',
  catworld: '<path class="k" d="M7.5 12 7 3.5 13 8h6l6-4.5-.5 8.5Z"/><circle class="k" cx="16" cy="17" r="10.5"/><path class="a" d="M9.5 15.5q3-2.5 4.5 1.5-3 1-4.5-1.5ZM22.5 15.5q-3-2.5-4.5 1.5 3 1 4.5-1.5Z"/><path class="n h" d="M3 21.5q13 7 26 0"/>',
  frame: '<path class="n" d="m10 7 6-4 6 4"/><path class="a" d="M3.5 7h25v21h-25Z"/><path class="t" d="M7.5 11h17v13h-17Z"/><circle cx="19.5" cy="14.5" r="1.7"/><path class="r" d="m7.5 24 5.5-7.5 4 4.5 2-2 5.5 5Z"/>',
  lastpage: '<path class="r" d="M3 6.5q7-2 13 1.5 6-3.5 13-1.5V26q-7-2-13 1.5Q10 24 3 26Z"/><path d="M5 5q6-1.5 11 2v17.5Q11 21.5 5 23ZM27 14V5q-6-1.5-11 2v17.5q2.5-1.5 5-1.9Z"/><path class="a" d="M27 14 21 22.6q-.5-6 6-8.6Z"/><path class="n" d="M8 10h5M8 13.5h5M8 17h3"/>',
  roster: '<path d="M5 3.5h22v25H5Z"/><path class="t" d="M8 6.5h9v11H8Z"/><path class="k" d="M8.8 17.5q.2-4 3.7-4t3.7 4Z"/><circle class="a" cx="12.5" cy="11" r="2.5"/><path class="n" d="M20 8h4M20 11.5h4M20 15h4"/><path class="r" d="M8 20.5h11V23H8Z"/><path class="a" d="M8 24h7v2H8Z"/>',
  gamepad: '<path class="r" d="M9.5 9h13q6 0 6.5 10 .3 6-3.5 6-2.5 0-5-5h-9q-2.5 5-5 5-3.8 0-3.5-6Q3.5 9 9.5 9Z"/><path class="k" d="M9.5 11.5h2.5v2h2V16h-2v2H9.5v-2h-2v-2.5h2Z"/><circle class="a" cx="21" cy="16.5" r="1.7"/><circle cx="24" cy="13.2" r="1.7"/><path class="n" d="M16 9V6.5h5V4"/>',
};
/* one icon as the page carries it: decoration beside the item's own words */
export const icon = (k) => `<svg class="ct-ico" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${ICONS[k]}</svg>`;
