/* Tr4velerz Studio (tr4velerz.studio, the shop/ folder, Vercel project numidea-shop): the catalogue.
 *
 * This file is the only place to edit sections and products. `node scripts/build-shop.mjs` writes every
 * store page (FR at the root, /en/, /ar/), shop/assets/catalog.js and shop/sitemap.xml from it.
 *
 * Owner decisions (survey 2026-11-28): a store hub at /, five sections, games and apps "Bientôt" with a
 * WhatsApp waitlist, Numidea's game UI with the store's own orange, physical goods sell here (Numidea only
 * teases them). The catalogue gets filled once the shop is built: add products below.
 *
 * A product:
 *   id       unique, lowercase, used in the bag and in ?add=<id>
 *   section  one of the SECTIONS ids
 *   name     { fr, en, ar }
 *   note     { fr, en, ar }  one short line under the name (optional)
 *   price    in DA, a whole number; null = "price coming", the card shows no add button
 *   options  optional { label: {fr,en,ar}, values: [{ id, fr, en, ar }] }  (sizes, colours)
 *   img      path under shop/ (optional; without one the card draws Kūro)
 *   page     path of its own product page (optional)
 *   max      most per order (default 5)
 *   ready    false = shown on the shelf as a teaser, not sold yet
 *   showcase false = kept off the hub's window and Numidea's shop window (still on its section's shelf)
 *   mock     'sheet' = draw a CSS sticker-sheet preview from `moods` (Kūro poses under shop/assets/kuro/),
 *            marked "Aperçu"; replaced by a real photo once `img` is set
 *
 * A product with no `page` gets one generated at /p/<id>/ (FR), /en/p/<id>/, /ar/p/<id>/.
 */

export const WHATSAPP_FALLBACK = '213672412578'; // the live number comes from shop/config.js (CMF_CONFIG.whatsapp)

export const SECTIONS = [
  {
    id: 'vetements', n: '01', city: { fr: 'Oran', en: 'Oran', ar: 'وهران' }, kuro: 'smug', kind: 'physical',
    // Kept from the placeholder page (owner rule: copy is never dropped); AR lines await native review (OWNER-CONTENT.md).
    lead: {
      fr: 'Tout le merch Numidea arrive ici : les vêtements et les stickers ; les mangas de Yasser et Kūro ont leur Bibliothèque.',
      en: 'All the Numidea merch lands here: clothing and stickers; Yasser and Kūro’s manga have their own Library.',
      ar: 'ملابس ومانغا وملصقات، قريبًا.',
    },
    name: { fr: 'Le Vestiaire', en: 'The Wardrobe', ar: 'الخزانة' },
    sub: { fr: 'Vêtements, merch et stickers', en: 'Clothing, merch and stickers', ar: 'ملابس وسلع وملصقات' },
    say: {
      fr: 'Ici, on habille les voyageurs. Les premières pièces arrivent : passe me voir souvent.',
      en: 'This is where travellers get dressed. The first pieces are on their way, so check back often.',
      ar: 'هنا نُلبس المسافرين. القطع الأولى في الطريق، عُد لزيارتي كثيرًا.',
    },
  },
  {
    id: 'bibliotheque', n: '02', city: { fr: 'Constantine', en: 'Constantine', ar: 'قسنطينة' }, kuro: 'loaf', kind: 'physical',
    name: { fr: 'La Bibliothèque', en: 'The Library', ar: 'المكتبة' },
    sub: { fr: 'Mangas et livres', en: 'Manga and books', ar: 'مانغا وكتب' },
    say: {
      fr: 'Les histoires de Yasser et Kūro, sur papier. Je garde la pile au chaud en attendant.',
      en: 'Yasser and Kūro’s stories, on paper. I’m keeping the pile warm until then.',
      ar: 'قصص ياسر وكورو على الورق. أحرس الكومة دافئة حتى ذلك الحين.',
    },
  },
  {
    id: 'jeux', n: '03', city: { fr: 'Tamanrasset', en: 'Tamanrasset', ar: 'تمنراست' }, kuro: 'peek', kind: 'digital',
    // Owner decision (PR #54 merge, 2026-11-29): this line stays on the Arcade.
    lead: {
      fr: 'Les jeux Numidea, à télécharger. Les enquêtes de Kūro commencent ici.',
      en: 'Numidea’s games, to download. Kūro’s investigations start here.',
      ar: 'ألعاب نوميديا للتحميل، قريبًا.',
    },
    name: { fr: 'L’Arcade', en: 'The Arcade', ar: 'الأركيد' },
    sub: { fr: 'Nos jeux', en: 'Our games', ar: 'ألعابنا' },
    say: {
      fr: 'Le premier jeu se prépare dans l’atelier. Inscris-toi et je te préviens dès qu’il sort.',
      en: 'The first game is being made in the workshop. Sign up and I’ll tell you the day it’s out.',
      ar: 'اللعبة الأولى قيد الإعداد في الورشة. سجّل وسأخبرك يوم صدورها.',
    },
  },
  {
    id: 'apps', n: '04', city: { fr: 'Ghardaïa', en: 'Ghardaïa', ar: 'غرداية' }, kuro: 'mug', kind: 'digital',
    // Owner decision (PR #54 merge, 2026-11-29): the WorkspaceHQ mention stays on the App Shelf.
    lead: {
      fr: 'Les applications Numidea, prêtes à installer. La première : WorkspaceHQ.',
      en: 'Numidea’s apps, ready to install. The first one: WorkspaceHQ.',
      ar: 'تطبيقات نوميديا، قريبًا. أولها: WorkspaceHQ.',
    },
    name: { fr: 'La Logithèque', en: 'The App Shelf', ar: 'رفّ التطبيقات' },
    sub: { fr: 'Nos applications', en: 'Our apps', ar: 'تطبيقاتنا' },
    say: {
      fr: 'Des outils faits par le studio, pour ton téléphone et ton ordinateur. Bientôt sur cette étagère.',
      en: 'Tools made by the studio, for your phone and your computer. On this shelf soon.',
      ar: 'أدوات من صنع الاستوديو لهاتفك وحاسوبك. قريبًا على هذا الرف.',
    },
  },
  {
    id: 'gadgets', n: '05', city: { fr: 'Alger', en: 'Algiers', ar: 'الجزائر' }, kuro: 'shook', kind: 'physical',
    name: { fr: 'Les Gadgets', en: 'Gadgets', ar: 'الأجهزة' },
    sub: { fr: 'Tech et accessoires', en: 'Tech and accessories', ar: 'تقنية وإكسسوارات' },
    say: {
      fr: 'Des écouteurs qui coupent le bruit. Même moi, j’ai sursauté. Paiement à la livraison.',
      en: 'Earbuds that cut the noise. Even I jumped. Pay on delivery.',
      ar: 'سماعات تعزل الضجيج. حتى أنا قفزت. الدفع عند الاستلام.',
    },
  },
];

export const PRODUCTS = [
  {
    // Owner pick (survey round 2, 2026-11-29): stays in Gadgets, off the showcase.
    id: 'cmf-buds-2a', section: 'gadgets', ready: true, showcase: false, price: 6500, max: 3,
    name: { fr: 'CMF Buds 2a', en: 'CMF Buds 2a', ar: 'CMF Buds 2a' },
    note: { fr: 'Réduction de bruit active · 3 couleurs', en: 'Active noise cancelling · 3 colours', ar: 'عزل نشط للضجيج · 3 ألوان' },
    img: 'assets/three-cases.webp',
    page: { fr: 'gadgets/cmf-buds-2a/', en: 'gadgets/cmf-buds-2a/', ar: 'ar/gadgets/cmf-buds-2a/' },
    options: {
      label: { fr: 'Couleur', en: 'Colour', ar: 'اللون' },
      values: [
        { id: 'orange', fr: 'Orange', en: 'Orange', ar: 'برتقالي' },
        { id: 'lightgrey', fr: 'Gris clair', en: 'Light grey', ar: 'رمادي فاتح' },
        { id: 'darkgrey', fr: 'Gris foncé', en: 'Dark grey', ar: 'رمادي داكن' },
      ],
    },
  },
  {
    // The Vestiaire's first line (survey round 2, 2026-11-29). No price yet: the owner sets it, then ready: true.
    id: 'stickers-kuro', section: 'vetements', ready: false, price: null,
    mock: 'sheet', moods: ['smug', 'love', 'peek', 'loaf', 'shook', 'mug'],
    name: { fr: 'Planche de 6 stickers Kūro', en: 'Sheet of 6 Kūro stickers', ar: 'لوحة من 6 ملصقات كورو' },
    note: { fr: 'Six humeurs de Kūro', en: 'Six Kūro moods', ar: 'ست حالات لكورو' },
    kuro: 'stamp',
  },
];
