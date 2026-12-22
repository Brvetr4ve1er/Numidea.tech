/* /carte/: La Carte. Applies ?lang=en|ar (French is baked in the page), opens a city's dossier from its seal,
   lights its route, and keeps the passport: one stamp per city whose door was taken. The stamps live in this
   browser only (localStorage, a convenience; the page works without it) and are announced to the game loop
   through window.numideaGame (assets/carry.js), the hook the game loop's slice 4 reads.
   Names follow the home's portals (assets/i18n/*.js, portals.*). */
(() => {
  const STORE = 'https://tr4velerz.studio/';
  const T = {
    fr: {
      title: 'La Carte · Numedia Labs', skip: 'Aller à la carte', home: '← Numedia Labs', readMap: 'LA CARTE', readSheet: 'FEUILLE 1', langNav: 'Langue',
      kicker: 'Le monde Numidea', h: 'La Carte',
      lede: 'Tout le monde Numidea tient sur une feuille : le studio au nord, et trois boutiques au bout des routes. Choisis une ville.',
      pass: 'Passeport', passHint: 'Un tampon par ville visitée. Le QG te l’offre : tu y es.', passDone: 'Quatre tampons : tu as fait le tour de la carte.',
      winBar: 'nuit · terrasse · la carte', say: 'Kūro garde la carte. Les routes rouges sont ouvertes ; le reste viendra.',
      winAlt: 'La nuit, sur une terrasse au-dessus de la mer, Yasser dessine sur son ordinateur ; Kūro, le chat noir, veille sur le sac à dos. Une carte est dépliée sur la table.',
      stageH: 'La carte interactive', here: 'Tu es ici', soon: 'Bientôt',
      legendBar: 'Légende', legendH: 'Comment lire la carte',
      lgSeal: 'Un sceau : une ville, une boutique ou le studio. Touche-le pour ouvrir son dossier.',
      lgRoute: 'Une route rouge : le chemin depuis le QG.', lgFog: 'Les hachures : terres à venir. Chaque calamité levée en efface un quart.', lgPaw: 'La patte de Kūro : tu es ici.',
      back: '← Revenir à la légende', carnetH: 'L’inventaire du monde', carnetS: 'Tout ce que Numedia a publié, rangé par ville.',
      places: 'lieux', kStore: 'Boutique', newTab: ' (nouvel onglet)',
      note: 'Carte dessinée à la main : les villes sont à leur vraie place, les frontières à main levée.',
      mapTitle: 'Carte de l’Algérie : le QG à Bordj Bou Arréridj, le Vestiaire à Oran, la Logithèque à Ghardaïa, l’Arcade à Tamanrasset',
      sea: 'MER MÉDITERRANÉE', sahara: 'SAHARA', ergW: 'Grand Erg Occidental', ergE: 'Grand Erg Oriental', tassili: 'Tassili n’Ajjer', hoggar: 'Hoggar', atlasS: 'Atlas saharien',
      fogA: 'TERRES À VENIR', fogB: 'TERRES À VENIR', nbMa: 'MAROC', nbTn: 'TUNISIE', nbLy: 'LIBYE', nbMl: 'MALI', nbNe: 'NIGER',
      alger: 'Alger', inSalah: 'In Salah', meniaa: 'El Meniaa', cartK: 'ATLAS DU STUDIO', cartS: 'Numidea · feuille 1',
      hqCity: 'Bordj Bou Arréridj', hqName: 'Le QG', hqWhat: 'Le studio Numedia',
      hqP: 'On l’appelle la capitale de l’électronique. Tout ce que le studio vend et raconte part d’ici.',
      oranCity: 'Oran', oranName: 'Le Vestiaire', oranWhat: 'Vêtements, mangas, stickers',
      oranP: 'La ville du raï. Le merch de Yasser et Kūro : vêtements, mangas imprimés, stickers.', oranGo: 'Entrer au Vestiaire',
      ghardaiaCity: 'Ghardaïa', ghardaiaName: 'La Logithèque', ghardaiaWhat: 'Applications',
      ghardaiaP: 'Le M’zab, des villes tracées il y a près de mille ans. Nos applications, de WorkspaceHQ aux outils de la Lanterne.', ghardaiaGo: 'Entrer à la Logithèque',
      tamanrassetCity: 'Tamanrasset', tamanrassetName: 'L’Arcade', tamanrassetWhat: 'Jeux',
      tamanrassetP: 'Le bout de la route, au pied du Hoggar, où l’on marchait aux étoiles. Nos jeux, à télécharger.', tamanrassetGo: 'Entrer à l’Arcade',
      fine: 'Sur tr4velerz.studio, dans un nouvel onglet. La boutique ouvre bientôt.', hqFine: '',
      stamped: (n) => `Tampon posé : ${n}.`,
      replay: 'Refaire la visite avec Kūro', secret: 'Secret',
      dossierNav: 'Dossier de la ville', zoomNav: 'Zoom de la carte', zoomIn: 'Rapprocher', zoomOut: 'Éloigner', labelsOff: 'Masquer les étiquettes',
      djanetCity: 'Djanet', djanetName: 'La tanière de Kūro', djanetWhat: 'Lieu secret',
      djanetP: 'Personne ne monte jusqu’ici. Tu as tes quatre tampons, alors je t’ouvre ma tanière : l’épisode où tout a commencé, et la bible où je suis le plus beau.',
      hqR: 'Rumeur : certaines routes finissent dans le brouillard. Sites que plus personne n’héberge, liens morts. Les Routes mortes.', oranR: 'Rumeur : ici, des visages vivent sans leurs propriétaires. Un nom, une marque, portés par un autre. Les Visages volés.', ghardaiaR: 'Rumeur : sur ce marché, l’argent part d’une main et n’arrive jamais dans l’autre. Les Paiements perdus.', tamanrassetR: 'Rumeur : une borne d’arcade, ici, ne perd jamais. Le Jeu truqué.', djanetR: 'Rumeur : entre les plus vieilles peintures du pays monte une fumée. Elle porte un nom que Yasser connaît.',
      lKuro: 'Le dernier départ, avec Kūro', lBible: 'La bible des personnages',
      q: {
        hi: 'Yo, voyageur. Moi c’est Kūro, le gardien de cette carte. Tout ce que le studio a fabriqué est rangé ici, ville par ville. Je te fais le tour ?',
        hiGo: 'On y va ▸', later: 'Plus tard', skip: 'Passer la visite', end: 'Fermer', reopen: 'Kūro : reprendre la visite',
        toG: (n) => `Le chiffre sur un sceau, c’est le nombre de trucs à voir dans la ville. Ghardaïa en a ${n}. Touche son sceau, je t’attends.`,
        atG: 'Les livres de la Lanterne, les outils, WorkspaceHQ : tout est là, et presque tout est gratuit. Prochaine étape : Oran, le Vestiaire. Touche son sceau.',
        atO: 'Le Vestiaire. Fringues, mangas, stickers. Passe la porte rouge et ton passeport prend un tampon. Dernière étape : Tamanrasset, tout au sud.',
        atT: 'Le bout de la route : les jeux et les histoires. Pose les quatre tampons et je te montre un coin que personne ne connaît. Bonne route !',
        found: 'Psst. Quatre tampons. Une ville vient d’apparaître au sud-est, dans le Tassili. Va voir, c’est chez moi.', look: 'J’y vais ▸',
      },
      passSecret: 'Quatre tampons : une cinquième ville vient d’apparaître sur la carte.',
      caseB: { hq: 'Le cours du soir', oran: 'Le logo vient après', ghardaia: 'Ma banque, sans piège', tamanrasset: 'Le jeu juste' },
      caseNone: (b) => `Pour lever cette calamité : le livre « ${b} », à la Librairie.`, caseOpen: (n, N, b) => `Enquête ouverte : ${n} quartiers sur ${N} du livre « ${b} ».`,
      caseDone: (b) => `Calamité levée : tu as fini « ${b} ». La ville respire.`, caseStart: 'Ouvrir le livre →', caseOn: 'Reprendre l’enquête →', caseAgain: 'Revoir le livre →',
      com: (s, l) => `Cette semaine, les joueurs de Numidea ont déjoué <b>${s}</b> pièges et fini <b>${l}</b> leçons.`,
      fogOpen: 'TERRES OUVERTES',
    },
    en: {
      title: 'The Map · Numedia Labs', skip: 'Skip to the map', home: '← Numedia Labs', readMap: 'THE MAP', readSheet: 'SHEET 1', langNav: 'Language',
      kicker: 'The Numidea world', h: 'The Map',
      lede: 'The whole Numidea world fits on one sheet: the studio up north, and three stores at the end of the roads. Pick a city.',
      pass: 'Passport', passHint: 'One stamp for each city you visit. The HQ gives you its own: you are here.', passDone: 'Four stamps: you have toured the whole map.',
      winBar: 'night · terrace · the map', say: 'Kūro guards the map. The red roads are open; the rest will come.',
      winAlt: 'At night, on a terrace above the sea, Yasser draws on his laptop; Kūro, the black cat, keeps watch on the backpack. A map lies open on the table.',
      stageH: 'The interactive map', here: 'You are here', soon: 'Soon',
      legendBar: 'Legend', legendH: 'How to read the map',
      lgSeal: 'A seal: a city, a store or the studio. Tap it to open its file.',
      lgRoute: 'A red road: the way from the HQ.', lgFog: 'The hatching: lands to come. Each calamity you lift clears a quarter of it.', lgPaw: 'Kūro’s paw: you are here.',
      back: '← Back to the legend', carnetH: 'The world’s inventory', carnetS: 'Everything Numedia has published, sorted by city.',
      places: 'places', kStore: 'Store', newTab: ' (opens in a new tab)',
      note: 'A hand-drawn map: the cities sit where they really are, the borders are freehand.',
      mapTitle: 'Map of Algeria: the HQ in Bordj Bou Arréridj, the Wardrobe in Oran, the App Shelf in Ghardaïa, the Arcade in Tamanrasset',
      sea: 'MEDITERRANEAN SEA', sahara: 'SAHARA', ergW: 'Great Western Erg', ergE: 'Great Eastern Erg', tassili: 'Tassili n’Ajjer', hoggar: 'Hoggar', atlasS: 'Saharan Atlas',
      fogA: 'LANDS TO COME', fogB: 'LANDS TO COME', nbMa: 'MOROCCO', nbTn: 'TUNISIA', nbLy: 'LIBYA', nbMl: 'MALI', nbNe: 'NIGER',
      alger: 'Algiers', inSalah: 'In Salah', meniaa: 'El Meniaa', cartK: 'THE STUDIO ATLAS', cartS: 'Numidea · sheet 1',
      hqCity: 'Bordj Bou Arréridj', hqName: 'The HQ', hqWhat: 'The Numedia studio',
      hqP: 'They call it the electronics capital. Everything the studio sells and tells starts here.',
      oranCity: 'Oran', oranName: 'The Wardrobe', oranWhat: 'Clothing, mangas, stickers',
      oranP: 'The city of raï. Yasser and Kūro’s merch: clothing, printed mangas, stickers.', oranGo: 'Enter the Wardrobe',
      ghardaiaCity: 'Ghardaïa', ghardaiaName: 'The App Shelf', ghardaiaWhat: 'Apps',
      ghardaiaP: 'The M’zab, towns laid out nearly a thousand years ago. Our apps, from WorkspaceHQ to the Lanterne’s tools.', ghardaiaGo: 'Enter the App Shelf',
      tamanrassetCity: 'Tamanrasset', tamanrassetName: 'The Arcade', tamanrassetWhat: 'Games',
      tamanrassetP: 'The end of the road, at the foot of the Hoggar, where people walked by the stars. Our games, to download.', tamanrassetGo: 'Enter the Arcade',
      fine: 'On tr4velerz.studio, in a new tab. The store opens soon.', hqFine: '',
      stamped: (n) => `Stamp added: ${n}.`,
      replay: 'Take the tour with Kūro again', secret: 'Secret',
      dossierNav: 'City file', zoomNav: 'Map zoom', zoomIn: 'Zoom in', zoomOut: 'Zoom out', labelsOff: 'Hide the labels',
      djanetCity: 'Djanet', djanetName: 'Kūro’s den', djanetWhat: 'Secret place',
      djanetP: 'Nobody climbs up here. You have your four stamps, so I’m opening my den: the episode where it all began, and the bible where I look my best.',
      hqR: 'Rumour: some roads end in fog. Sites nobody hosts any more, dead links. The Dead Roads.', oranR: 'Rumour: faces live here without their owners. A name, a brand, worn by someone else. The Stolen Faces.', ghardaiaR: 'Rumour: in this market, money leaves one hand and never reaches the other. The Lost Payments.', tamanrassetR: 'Rumour: one arcade cabinet here never loses. The Rigged Game.', djanetR: 'Rumour: smoke rises between the oldest paintings in the land. It carries a name Yasser knows.',
      lKuro: 'The last departure, with Kūro', lBible: 'The character bible',
      q: {
        hi: 'Yo, traveller. I’m Kūro, keeper of this map. Everything the studio has made is filed here, city by city. Want the tour?',
        hiGo: 'Let’s go ▸', later: 'Later', skip: 'Skip the tour', end: 'Close', reopen: 'Kūro: resume the tour',
        toG: (n) => `The number on a seal is how many things there are to see in that city. Ghardaïa has ${n}. Tap its seal, I’ll wait.`,
        atG: 'The Lanterne’s books, the tools, WorkspaceHQ: it’s all here, and nearly all of it is free. Next stop: Oran, the Wardrobe. Tap its seal.',
        atO: 'The Wardrobe. Clothes, mangas, stickers. Walk through the red door and your passport gets a stamp. Last stop: Tamanrasset, all the way south.',
        atT: 'The end of the road: games and stories. Collect all four stamps and I’ll show you a spot nobody knows. Safe travels!',
        found: 'Psst. Four stamps. A city just appeared in the south-east, in the Tassili. Go and look, it’s my place.', look: 'On my way ▸',
      },
      passSecret: 'Four stamps: a fifth city just appeared on the map.',
      caseB: { hq: 'The evening class', oran: 'The logo comes later', ghardaia: 'My bank, no traps', tamanrasset: 'The fair game' },
      caseNone: (b) => `To lift this calamity: the book « ${b} », at the Librairie.`, caseOpen: (n, N, b) => `Case open: ${n} of ${N} districts of « ${b} ».`,
      caseDone: (b) => `Calamity lifted: you finished « ${b} ». The city breathes again.`, caseStart: 'Open the book →', caseOn: 'Resume the case →', caseAgain: 'Revisit the book →',
      com: (s, l) => `This week, Numidea players beat <b>${s}</b> traps and finished <b>${l}</b> lessons.`,
      fogOpen: 'LANDS OPENED',
    },
    ar: {
      title: 'الخريطة · نوميديا لابز', skip: 'انتقل إلى الخريطة', home: 'نوميديا لابز →', readMap: 'الخريطة', readSheet: 'الورقة 1', langNav: 'اللغة',
      kicker: 'عالم نوميديا', h: 'الخريطة',
      lede: 'عالم نوميديا كله على ورقة واحدة: الاستوديو في الشمال، وثلاثة متاجر في نهاية الطرق. اختر مدينة.',
      pass: 'جواز السفر', passHint: 'ختم لكل مدينة تزورها. المقر يمنحك ختمه: أنت هنا.', passDone: 'أربعة أختام: طفت الخريطة كلها.',
      winBar: 'ليل · شرفة · الخريطة', say: 'كورو يحرس الخريطة. الطرق الحمراء مفتوحة، والباقي سيأتي.',
      winAlt: 'في الليل، على شرفة تطل على البحر، يرسم ياسر على حاسوبه؛ وكورو، القط الأسود، يحرس حقيبة الظهر. خريطة مفرودة على الطاولة.',
      stageH: 'الخريطة التفاعلية', here: 'أنت هنا', soon: 'قريبًا',
      legendBar: 'مفتاح الخريطة', legendH: 'كيف تقرأ الخريطة',
      lgSeal: 'الختم: مدينة، متجر أو الاستوديو. المسه لفتح ملفه.',
      lgRoute: 'الطريق الأحمر: الدرب من المقر.', lgFog: 'التظليل: أراضٍ قادمة. كل مصيبة ترفعها تمحو ربعه.', lgPaw: 'أثر مخلب كورو: أنت هنا.',
      back: 'العودة إلى مفتاح الخريطة →', carnetH: 'جرد العالم', carnetS: 'كل ما نشرته نوميديا، مرتبًا حسب المدينة.',
      places: 'أماكن', kStore: 'متجر', newTab: ' (يفتح في تبويب جديد)',
      note: 'خريطة مرسومة باليد: المدن في أماكنها الحقيقية، والحدود بخط اليد.',
      mapTitle: 'خريطة الجزائر: المقر في برج بوعريريج، غرفة الملابس في وهران، مكتبة التطبيقات في غرداية، الأركيد في تمنراست',
      sea: 'البحر الأبيض المتوسط', sahara: 'الصحراء', ergW: 'العرق الغربي الكبير', ergE: 'العرق الشرقي الكبير', tassili: 'طاسيلي ناجر', hoggar: 'الهقار', atlasS: 'الأطلس الصحراوي',
      fogA: 'أراضٍ قادمة', fogB: 'أراضٍ قادمة', nbMa: 'المغرب', nbTn: 'تونس', nbLy: 'ليبيا', nbMl: 'مالي', nbNe: 'النيجر',
      alger: 'الجزائر', inSalah: 'عين صالح', meniaa: 'المنيعة', cartK: 'أطلس الاستوديو', cartS: 'نوميديا · الورقة 1',
      hqCity: 'برج بوعريريج', hqName: 'المقر', hqWhat: 'استوديو نوميديا',
      hqP: 'يسمّونها عاصمة الإلكترونيات. كل ما يبيعه الاستوديو ويرويه ينطلق من هنا.',
      oranCity: 'وهران', oranName: 'غرفة الملابس', oranWhat: 'ملابس، مانغا، ملصقات',
      oranP: 'مدينة الراي. منتجات ياسر وكورو: ملابس، مانغا مطبوعة، ملصقات.', oranGo: 'ادخل غرفة الملابس',
      ghardaiaCity: 'غرداية', ghardaiaName: 'مكتبة التطبيقات', ghardaiaWhat: 'تطبيقات',
      ghardaiaP: 'ميزاب، مدن خُطّطت منذ قرابة ألف عام. تطبيقاتنا، من WorkspaceHQ إلى أدوات الفانوس.', ghardaiaGo: 'ادخل مكتبة التطبيقات',
      tamanrassetCity: 'تمنراست', tamanrassetName: 'الأركيد', tamanrassetWhat: 'ألعاب',
      tamanrassetP: 'آخر الطريق، عند سفح الهقار، حيث كانوا يسيرون بهدي النجوم. ألعابنا، للتحميل.', tamanrassetGo: 'ادخل الأركيد',
      fine: 'على tr4velerz.studio، في تبويب جديد. المتجر يفتح قريبًا.', hqFine: '',
      stamped: (n) => `وُضع الختم: ${n}.`,
      replay: 'أعد الجولة مع كورو', secret: 'سرّي',
      dossierNav: 'ملف المدينة', zoomNav: 'تكبير الخريطة', zoomIn: 'تكبير', zoomOut: 'تصغير', labelsOff: 'إخفاء التسميات',
      djanetCity: 'جانت', djanetName: 'عرين كورو', djanetWhat: 'مكان سرّي',
      djanetP: 'لا أحد يصعد إلى هنا. معك أختامك الأربعة، فسأفتح لك عريني: الحلقة التي بدأ فيها كل شيء، والدليل الذي أبدو فيه في أجمل حالاتي.',
      hqR: 'يُقال: بعض الطرق تنتهي في الضباب. مواقع لم يعد أحد يستضيفها، وروابط ميتة. الطرق الميتة.', oranR: 'يُقال: هنا وجوه تعيش بلا أصحابها. اسم وعلامة يرتديهما غيرهم. الوجوه المسروقة.', ghardaiaR: 'يُقال: في هذا السوق، يخرج المال من يد ولا يصل إلى الأخرى. المدفوعات الضائعة.', tamanrassetR: 'يُقال: هنا آلة أركيد لا تخسر أبدًا. اللعبة المغشوشة.', djanetR: 'يُقال: بين أقدم رسوم البلاد يتصاعد دخان. يحمل اسمًا يعرفه ياسر.',
      lKuro: 'الرحلة الأخيرة، مع كورو', lBible: 'دليل الشخصيات',
      q: {
        hi: 'أهلًا يا مسافر. أنا كورو، حارس هذه الخريطة. كل ما صنعه الاستوديو مرتب هنا، مدينةً مدينة. أأخذك في جولة؟',
        hiGo: 'هيا بنا ◂', later: 'لاحقًا', skip: 'تخطَّ الجولة', end: 'إغلاق', reopen: 'كورو: تابع الجولة',
        toG: (n) => `الرقم على الختم هو عدد ما يمكن رؤيته في المدينة. في غرداية ${n}. المس ختمها، سأنتظرك.`,
        atG: 'كتب الفانوس، والأدوات، وWorkspaceHQ: كلها هنا، وأغلبها مجاني. المحطة التالية: وهران، غرفة الملابس. المس ختمها.',
        atO: 'غرفة الملابس. ملابس، مانغا، ملصقات. ادخل من الباب الأحمر وسيُختم جوازك. المحطة الأخيرة: تمنراست، في أقصى الجنوب.',
        atT: 'آخر الطريق: الألعاب والحكايات. اجمع الأختام الأربعة وسأريك مكانًا لا يعرفه أحد. طريق السلامة!',
        found: 'بسّ. أربعة أختام. ظهرت مدينة في الجنوب الشرقي، في الطاسيلي. اذهب وانظر، إنه بيتي.', look: 'أنا قادم ◂',
      },
      passSecret: 'أربعة أختام: ظهرت مدينة خامسة على الخريطة.',
      caseB: { hq: 'درس المساء', oran: 'الشعار يأتي لاحقًا', ghardaia: 'بنكي بلا فخاخ', tamanrasset: 'اللعبة العادلة' },
      caseNone: (b) => `لرفع هذه المصيبة: كتاب «${b}» في المكتبة.`, caseOpen: (n, N, b) => `التحقيق مفتوح: ${n} من ${N} أحياء في كتاب «${b}».`,
      caseDone: (b) => `رُفعت المصيبة: أنهيت «${b}». المدينة تتنفّس.`, caseStart: 'افتح الكتاب ←', caseOn: 'استأنف التحقيق ←', caseAgain: 'راجع الكتاب ←',
      com: (s, l) => `هذا الأسبوع، أفشل لاعبو نوميديا <b>${s}</b> فخًّا وأنهوا <b>${l}</b> درسًا.`,
      fogOpen: 'أراضٍ مفتوحة',
    },
  };
  const SEAL = { hq: '旅', oran: '品', ghardaia: '技', tamanrasset: '遊', djanet: '秘' };
  const ORDER = ['hq', 'oran', 'ghardaia', 'tamanrasset', 'djanet'];
  const CITIES = ORDER.slice(0, 4);
  // the secret place's file: its two links (it has no store door)
  const DEN = [['../hub/lanterne/kuro.html', 'lKuro'], ['../hub/bible/', 'lBible']];

  const q = new URLSearchParams(location.search);
  const lang = T[q.get('lang')] ? q.get('lang') : 'fr';
  const t = T[lang];
  const $ = (id) => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const game = (what) => { try { window.numideaGame && window.numideaGame(what); } catch { /* the game never blocks the map */ } };
  /* pages that have their own /en/ and /ar/ copies open those (site audit B03: ../tarifs/?lang=en served the French
     guide); every other page reads ?lang= */
  const LOCAL = /^\.\.\/(tarifs\/|hub\/(?!brand\/|bible\/))/;
  const withLang = (href) => (lang === 'fr' || /^https?:/.test(href) ? href
    : LOCAL.test(href) ? href.replace(/^\.\.\//, `../${lang}/`)
    : href.replace(/^([^#]*?)(#.*)?$/, (m, p, h) => `${p}?lang=${lang}${h || ''}`));

  /* ---------- language ---------- */
  const root = document.documentElement;
  root.lang = lang; root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = t.title;
  document.querySelectorAll('[data-t]').forEach((n) => { const v = t[n.dataset.t]; if (typeof v === 'string') n.textContent = v; });
  // the inventory's titles carry their translations (build-carte.mjs, from carte/registry.json)
  if (lang !== 'fr') document.querySelectorAll('[data-en]').forEach((n) => { const v = n.dataset[lang]; if (v) n.textContent = v; });
  document.querySelectorAll('[data-t-aria]').forEach((n) => n.setAttribute('aria-label', t[n.dataset.tAria]));
  document.querySelectorAll('[data-t-alt]').forEach((n) => n.setAttribute('alt', t[n.dataset.tAlt]));
  document.querySelectorAll('.ct-lang a').forEach((a) => { if (a.dataset.l === lang) a.setAttribute('aria-current', 'true'); });
  root.classList.remove('ct-wait');   // the words are in: the page shows (index.html's head script hid it for en/ar)
  if (lang !== 'fr') document.querySelectorAll('.ct-log a[href^="../"],.ct-home').forEach((a) => a.setAttribute('href', withLang(a.getAttribute('href'))));
  // the store links say which city sent the visitor (the game loop's ?from= convention)
  const storeHref = (city) => `${STORE}?from=numidea&city=${city}${lang === 'fr' ? '' : `&lang=${lang}`}`;

  /* ---------- the passport ---------- */
  const KEY = 'numidea-carte-stamps';
  let stamps = ['hq'];
  try { const s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) stamps = [...new Set(['hq', ...s.filter((c) => CITIES.includes(c))])]; } catch { /* storage may be off */ }
  const drawPass = (fresh) => {
    document.querySelectorAll('.ct-stamp').forEach((li) => {
      const on = stamps.includes(li.dataset.city); li.classList.toggle('is-on', on);
      if (on && li.dataset.city === fresh && !still) { li.classList.remove('is-new'); void li.offsetWidth; li.classList.add('is-new'); }
    });
    $('ct-pass-n').textContent = `${stamps.length}/4`;
    if (stamps.length === 4) { document.querySelector('.ct-pass__h').textContent = t.passSecret; reveal(); }
  };
  // four stamps open the fifth city, Djanet: Kūro's den (survey 2026-11-29, « a 5th secret pin unlocks »)
  const reveal = () => { const li = document.querySelector('.ct-city[data-city="djanet"]'); if (li && li.hidden) { li.hidden = false; game('map-secret-djanet'); } };
  const stamp = (city) => {
    if (stamps.includes(city)) return;
    stamps.push(city); drawPass(city);
    if (stamps.length === 4) quest.found();
    try { localStorage.setItem(KEY, JSON.stringify(stamps)); } catch { /* storage may be off */ }
    game(`map-stamp-${city}`);
  };
  drawPass();

  /* ---------- the calamities (2026-12-21, plan step 14 « La Carte that lives ») ----------
     Each city's rumour is a calamity, and one book of the Librairie lifts it: the Dead Roads (QG) with Le cours du soir,
     the Stolen Faces (Oran) with Le logo vient après, the Lost Payments (Ghardaïa) with Ma banque sans piège, the Rigged
     Game (Tamanrasset) with Le jeu juste. The state comes from the player's real completions (the books' own keys, read
     the way hub/game.js reads them, against assets/nav/game.json): no book opened, a case open (n of N districts), or
     lifted (every main district done: the seal gets its check, the rumour is struck). Each lifted calamity clears a
     quarter of the hatched « lands to come ». A passeport restored on this phone brings its completions with it. */
  const CASE = { hq: 'cours-du-soir', oran: 'marque', ghardaia: 'banque', tamanrasset: 'jeu' };
  const cases = {};
  const readCases = (D) => {
    const get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
    for (const [city, slug] of Object.entries(CASE)) {
      const b = D.books.find((x) => x.slug === slug); if (!b) continue;
      const S = get(b.store), all = b.acts.flatMap((a) => a.d), main = b.acts.filter((a) => !a.side).flatMap((a) => a.d);
      const done = S && S.v === 1 && S.d ? all.filter((id) => S.d[id] && S.d[id].a && S.d[id].x) : [];
      cases[city] = { slug, n: done.length, of: all.length, solved: main.every((id) => done.includes(id)) };
    }
    const solved = Object.values(cases).filter((c) => c.solved).length;
    document.querySelectorAll('.ct-city').forEach((li) => li.classList.toggle('is-solved', !!(cases[li.dataset.city] || {}).solved));
    const fog = document.querySelector('.m-fog'); if (fog) fog.style.opacity = String(1 - solved / 4);
    document.querySelectorAll('.m-fog-t').forEach((n) => { if (solved === 4) { n.textContent = t.fogOpen; n.style.opacity = '.55'; } else n.style.opacity = String(.55 * (1 - solved / 4)); });
    if (open) drawCase(open);
    if (solved) game(`map-cases-${solved}`);
  };
  function drawCase(city) {
    const box = $('ct-d-case'), c = cases[city], r = $('ct-d-r');
    if (!box) return;
    r.classList.toggle('is-solved', !!(c && c.solved));
    if (!c) { box.hidden = true; return; }
    const name = t.caseB[city];
    box.hidden = false; box.classList.toggle('is-solved', c.solved);
    $('ct-d-case-t').textContent = c.solved ? t.caseDone(name) : c.n ? t.caseOpen(c.n, c.of, name) : t.caseNone(name);
    const a = $('ct-d-case-a'); a.href = withLang(`../hub/lanterne/${c.slug}.html`);
    a.textContent = c.solved ? t.caseAgain : c.n ? t.caseOn : t.caseStart;
  }
  fetch('../assets/nav/game.json').then((r) => r.json()).then((D) => { if (D && Array.isArray(D.books)) readCases(D); }).catch(() => { /* the map works without it */ });

  /* ---------- the community counter: this week's sums for every player (api/community.js, D1). Hidden while the
     server has no database, and under ten lessons (a counter at 2 is not social proof). ---------- */
  fetch('/api/community').then((r) => r.json()).then((j) => {
    if (!j || !j.ready || (j.lessons + j.scams) < 10) return;
    const fmt = (n) => { try { return Number(n).toLocaleString(lang === 'ar' ? 'ar-DZ-u-nu-latn' : lang === 'en' ? 'en-US' : 'fr-FR'); } catch { return String(n); } };
    const el = $('ct-com'); el.innerHTML = t.com(fmt(j.scams), fmt(j.lessons)); el.hidden = false;
  }).catch(() => { /* a static preview has no /api */ });

  /* ---------- zoom (survey 2026-11-29: pinch and drag on a phone) ----------
     The map scales inside its sheet (which clips it only while zoomed); the seals keep their size. Two fingers
     pinch, one finger drags once zoomed; the + and − buttons do the same around the centre, for every pointer
     and the keyboard. At 1× the page scrolls through the map as before. */
  {
    const sheet = $('ct-sheet'), mapEl = $('ct-map'), bIn = document.querySelector('[data-z="in"]'), bOut = document.querySelector('[data-z="out"]');
    let z = 1, tx = 0, ty = 0, moved = false;
    const MAX = 12, pts = new Map(); let g = null;   // 12×: down to a single street (owner, 2026-12-18: « zoomable au maximum »)
    const set = (nz, cx, cy) => {   // nz around the point (cx, cy) in the sheet's own pixels
      const w = mapEl.offsetWidth, h = mapEl.offsetHeight;
      nz = Math.min(MAX, Math.max(1, nz));
      tx = cx - (cx - tx) * (nz / z); ty = cy - (cy - ty) * (nz / z); z = nz;
      tx = Math.min(0, Math.max(w * (1 - z), tx)); ty = Math.min(0, Math.max(h * (1 - z), ty));
      if (z === 1) { tx = 0; ty = 0; }
      mapEl.style.transform = z === 1 ? '' : `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${z.toFixed(3)})`;
      mapEl.style.setProperty('--z', z.toFixed(3));
      sheet.classList.toggle('is-zoomed', z > 1);
      bIn.disabled = z >= MAX; bOut.disabled = z <= 1;
    };
    const local = (e) => { const r = mapEl.parentNode.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    [bIn, bOut].forEach((b) => b.addEventListener('click', () => set(b === bIn ? z * 1.6 : z / 1.6, mapEl.offsetWidth / 2, mapEl.offsetHeight / 2)));
    mapEl.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch' && z === 1) return;
      pts.set(e.pointerId, local(e)); moved = false;
      const [a, b] = [...pts.values()];
      g = b ? { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z } : { x: a.x, y: a.y, tx, ty };
    });
    mapEl.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, local(e));
      const [a, b] = [...pts.values()];
      if (b && g.d) { moved = true; const nz = g.z * Math.hypot(a.x - b.x, a.y - b.y) / g.d; set(nz, (a.x + b.x) / 2, (a.y + b.y) / 2); }
      else if (!b && z > 1 && g && g.tx !== undefined) {
        const dx = a.x - g.x, dy = a.y - g.y; if (Math.hypot(dx, dy) > 6) moved = true;
        if (moved) { tx = g.tx + dx; ty = g.ty + dy; set(z, 0, 0); }
      }
    });
    const up = (e) => { pts.delete(e.pointerId); const [a] = [...pts.values()]; g = a ? { x: a.x, y: a.y, tx, ty } : null; };
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => mapEl.addEventListener(n, up));
    // a drag or a pinch is not a tap on a seal
    mapEl.addEventListener('click', (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
    addEventListener('resize', () => set(z, 0, 0));
    // a mouse or a trackpad: a pinch (ctrl + wheel) always zooms at the pointer; a plain wheel zooms once the map is
    // zoomed, so at 1× the page still scrolls past it; a double click zooms in at the point
    mapEl.addEventListener('wheel', (e) => {
      if (!e.ctrlKey && !e.metaKey && z === 1) return;
      e.preventDefault(); const p = local(e); set(z * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), p.x, p.y);
    }, { passive: false });
    mapEl.addEventListener('dblclick', (e) => { if (e.target.closest('.ct-pin')) return; const p = local(e); set(z * 2, p.x, p.y); });
    // 名: the plates step aside so the drawing shows; a seal still names itself on hover, focus or choice (remembered here)
    const bare = document.querySelector('[data-z="labels"]');
    const setBare = (on) => { sheet.classList.toggle('is-bare', on); bare.setAttribute('aria-pressed', String(on)); };
    try { setBare(localStorage.getItem('numidea-carte-bare') === '1'); } catch { /* storage may be off */ }
    bare.addEventListener('click', () => { const on = !sheet.classList.contains('is-bare'); setBare(on); try { localStorage.setItem('numidea-carte-bare', on ? '1' : '0'); } catch { /* storage may be off */ } });
  }

  /* ---------- Kūro's quest (survey 2026-11-29: a first-visit tour, playful, tutoiement) ----------
     An RPG dialogue box at the foot of the screen: Kūro asks, then sends the visitor to Ghardaïa, Oran and
     Tamanrasset in turn, one seal at a time (the seal to touch wears a dashed ring). Shown once per browser
     (localStorage, a convenience); the legend's button replays it. Four stamps bring him back once, for Djanet. */
  const QKEY = 'numidea-carte-quest', box = $('ct-quest');
  const mem = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } return null; };
  const ring = (city) => document.querySelectorAll('.ct-city').forEach((li) => li.classList.toggle('is-quest', li.dataset.city === city));
  const count = (city) => (document.querySelector(`.ct-city[data-city="${city}"]`) || {}).dataset?.n || '';
  const STEPS = [
    { say: () => t.q.hi, go: 'hiGo', skip: 'later', want: null },
    { say: () => t.q.toG(count('ghardaia')), skip: 'skip', want: 'ghardaia' },
    { say: () => t.q.atG, skip: 'skip', want: 'oran' },
    { say: () => t.q.atO, skip: 'skip', want: 'tamanrasset' },
    { say: () => t.q.atT, go: 'end', want: null, last: true },
  ];
  const quest = {
    at: -1,
    draw() {
      const st = STEPS[this.at], go = $('ct-q-go'), skip = $('ct-q-skip');
      $('ct-q-say').textContent = st.say(); $('ct-q-n').textContent = `${this.at + 1}/${STEPS.length}`;
      go.hidden = !st.go; if (st.go) go.textContent = t.q[st.go];
      skip.hidden = !st.skip; if (st.skip) skip.textContent = t.q[st.skip];
      ring(st.want); box.hidden = false; document.body.classList.add('is-quest'); land(box);
    },
    start(focus) { if (!box) return; this.at = 0; unfold(); this.draw(); if (focus) $('ct-q-go').focus({ preventScroll: true }); },   // never steals focus on load
    stop() { this.at = -1; unfold(); box.hidden = true; ring(null); document.body.classList.remove('is-quest'); mem(QKEY, 'done'); },
    next() { if (this.at < 0) return; if (STEPS[this.at].last) { this.stop(); return; } this.at += 1; this.draw(); },
    on(city) { if (this.at > 0 && STEPS[this.at].want === city) this.next(); },
    first() { if (!box) return; const m = mem(QKEY); if (m === 'done') return; this.start(); if (m === 'folded') fold(); },
    found() {   // the den is open: Kūro says so once
      if (!box || mem('numidea-carte-den') === 'seen') return; mem('numidea-carte-den', 'seen');
      this.at = -1; $('ct-q-say').textContent = t.q.found; $('ct-q-n').textContent = '秘';
      const go = $('ct-q-go'); go.hidden = false; go.textContent = t.q.look; $('ct-q-skip').hidden = true;
      ring('djanet'); box.hidden = false; document.body.classList.add('is-quest'); land(box); box.dataset.den = '1';
    },
  };
  /* Folded (owner's visual-sweep pick, 2026-12-08): the box sat over the bottom third of the map. It opens once as a
     bubble, then folds into Kūro's head in the start corner when the visitor scrolls or says « Plus tard »; the head
     opens it again where it was. A browser that folded it once comes back to the head, not the bubble. */
  const head = box && document.createElement('button');
  // The folded head is its own button (a sibling of the box, fixed in the start corner), shown as the box goes invisible: the box
  // itself never changes size in view, which the layout-shift metric would count (0.024 on a desktop, 0.11 at 320 wide, ceiling 0.01).
  const pill = box && document.createElement('button');
  const fold = () => { if (!box || box.hidden || box.classList.contains('is-folded')) return; box.classList.add('is-folded'); head.setAttribute('aria-expanded', 'false'); pill.hidden = false; if (quest.at >= 0) mem(QKEY, 'folded'); };
  function unfold() { if (!box || !box.classList.contains('is-folded')) return; box.classList.remove('is-folded'); head.setAttribute('aria-expanded', 'true'); pill.hidden = true; }
  if (box) {
    const face = box.querySelector('.ct-quest__face');
    head.type = 'button'; head.className = 'ct-quest__head'; head.setAttribute('aria-label', t.q.reopen); head.setAttribute('aria-expanded', 'true'); head.setAttribute('aria-controls', 'ct-quest');
    face.replaceWith(head); head.appendChild(face);
    pill.type = 'button'; pill.className = 'ct-quest__pill'; pill.hidden = true; pill.setAttribute('aria-label', t.q.reopen); pill.setAttribute('aria-controls', 'ct-quest'); pill.setAttribute('aria-expanded', 'false');
    pill.appendChild(face.cloneNode(true)); document.body.appendChild(pill);
    pill.addEventListener('click', () => { unfold(); land(box); scrollMark = scrollY; });
    head.addEventListener('click', () => { if (box.classList.contains('is-folded')) { unfold(); land(box); scrollMark = scrollY; } else fold(); });
    // the head stays beside the map only: over the hero and the inventory it sat on the words (2026-12-22)
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => es.forEach((e) => { pill.style.visibility = e.isIntersecting ? '' : 'hidden'; }), { rootMargin: '0px 0px -25% 0px' }).observe($('ct-stage'));
    let scrollMark = scrollY;
    addEventListener('scroll', () => { if (!box.hidden && !box.classList.contains('is-folded') && Math.abs(scrollY - scrollMark) > 160) fold(); if (box.classList.contains('is-folded')) scrollMark = scrollY; }, { passive: true });
    const drawn = quest.draw; quest.draw = function () { drawn.call(this); scrollMark = scrollY; };
    $('ct-q-go').addEventListener('click', () => {
      if (box.dataset.den) { delete box.dataset.den; box.hidden = true; ring(null); document.body.classList.remove('is-quest'); show('djanet', true); return; }
      quest.next();
    });
    $('ct-q-skip').addEventListener('click', () => { if (quest.at === 0) fold(); else quest.stop(); });
  }

  /* ---------- the inventory's tabs (2026-12-22): one city's bag open at a time ----------
     The bags are baked open; here they become tab panels. Choosing a city on the map opens its bag too, so the
     two halves of the page always speak of the same place. Arrow keys, Home and End move along the tabs. */
  const tabs = [...document.querySelectorAll('.ct-tab')];
  const bag = (city, focus) => {
    if (!tabs.some((b) => b.dataset.city === city)) return;   // Djanet has no bag
    tabs.forEach((b) => {
      const on = b.dataset.city === city;
      b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
      $(b.getAttribute('aria-controls')).hidden = !on;
      if (on && focus) b.focus();
    });
  };
  if (tabs.length) {
    const list = $('ct-tabs');
    list.setAttribute('role', 'tablist'); list.setAttribute('aria-labelledby', 'ct-carnet-h');
    list.parentNode.classList.add('has-tabs');
    tabs.forEach((b) => {
      const p = $(b.getAttribute('aria-controls'));
      b.setAttribute('role', 'tab'); p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id);
      b.addEventListener('click', () => { bag(b.dataset.city); game(`map-bag-${b.dataset.city}`); });
    });
    list.addEventListener('keydown', (e) => {
      const i = tabs.indexOf(document.activeElement), d = lang === 'ar' ? -1 : 1, n = tabs.length;
      const to = { ArrowRight: i + d, ArrowLeft: i - d, Home: 0, End: n - 1 }[e.key];
      if (i < 0 || to === undefined) return;
      e.preventDefault(); bag(tabs[(to + n) % n].dataset.city, true);
    });
    bag('hq');
  }

  /* ---------- the dossier ---------- */
  const map = $('ct-map'), legend = $('ct-dos-legend'), file = $('ct-dos-city');
  const pins = [...document.querySelectorAll('.ct-pin')];
  const land = (box) => { if (still) return; box.classList.remove('is-new'); void box.offsetWidth; box.classList.add('is-new'); };
  const light = (city) => {
    map.classList.toggle('is-focus', !!city);
    document.querySelectorAll('.ct-city').forEach((li) => li.classList.toggle('is-on', li.dataset.city === city));
    document.querySelectorAll('.m-route').forEach((r) => r.classList.toggle('is-on', !!city && (r.dataset.route === city || (city === 'tamanrasset' && r.dataset.route === 'ghardaia'))));
  };
  /* Kūro walks the chosen road: from just outside the HQ's seal to just short of the city's, once; the
     route lights first. Under reduced motion he is simply there. A new choice stops the walk in progress. */
  const kuro = document.getElementById('m-kuro'), feet = kuro && kuro.querySelector('.m-kuro-f'), cel = kuro && kuro.querySelector('.m-kuro-s');
  // the sprite strip (build-carte.mjs KC): five walk cells, then the sitting one; a cell is 135 px wide
  const CELL = 135, WALK = 5, SIT = 5, STRIDE = 9;
  let walking = 0;
  const place = (x, y, dir, frame) => { kuro.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); feet.setAttribute('transform', `scale(${dir} 1)`); cel.setAttribute('x', String(-frame * CELL)); };
  const walk = (city) => {
    cancelAnimationFrame(walking);
    const road = document.querySelector(`.m-route[data-route="${city}"]`);
    if (!kuro || !cel || !road || !road.getTotalLength) { if (kuro) kuro.classList.remove('is-on'); return; }
    const len = road.getTotalLength(), from = 34, to = len - 40;
    const at = (s) => road.getPointAtLength(Math.max(0, Math.min(len, s)));
    const dirAt = (s) => (at(s + 2).x >= at(s).x ? 1 : -1);
    const pose = (s) => { const a = at(s); place(a.x, a.y, dirAt(s), Math.floor(s / STRIDE) % WALK); };
    const sit = () => { const a = at(to); place(a.x, a.y, dirAt(to - 4), SIT); };
    kuro.classList.add('is-on');
    if (still) { sit(); return; }
    const dur = Math.min(2600, Math.max(900, (to - from) * 2.6)); let t0 = 0;
    const step = (now) => {
      t0 = t0 || now; const k = Math.min(1, (now - t0) / dur), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      pose(from + (to - from) * e);
      if (k < 1) walking = requestAnimationFrame(step); else sit();
    };
    walking = requestAnimationFrame(step);
  };
  let open = null;
  const show = (city, focus) => {
    open = city; bag(city);
    pins.forEach((b) => b.setAttribute('aria-pressed', String(b.closest('.ct-city').dataset.city === city)));
    light(city);
    $('ct-d-city').textContent = t[`${city}City`];
    $('ct-d-n').textContent = String(ORDER.indexOf(city) + 1).padStart(2, '0');
    $('ct-d-seal').textContent = SEAL[city];
    $('ct-d-h').textContent = t[`${city}Name`];
    $('ct-d-what').textContent = t[`${city}What`];
    $('ct-d-p').textContent = t[`${city}P`];
    $('ct-d-r').textContent = t[`${city}R`] || '';
    drawCase(city);
    const links = $('ct-d-links'); links.textContent = '';
    const go = $('ct-d-go');
    // the city's inventory: the road log's own links (its store door excepted: that is the big button)
    document.querySelectorAll(`.ct-log [data-city="${city}"] a:not([target])`).forEach((a) => { const li = document.createElement('li'); li.append(a.cloneNode(true)); links.append(li); });
    if (city === 'djanet') DEN.forEach(([href, k]) => { const li = document.createElement('li'), a = document.createElement('a'); a.href = withLang(href); a.textContent = t[k]; li.append(a); links.append(li); });
    if (city === 'hq' || city === 'djanet') {
      go.hidden = true; $('ct-d-fine').textContent = t.hqFine;
    } else {
      go.hidden = false; go.href = storeHref(city); go.dataset.city = city;
      $('ct-d-go-t').textContent = t[`${city}Go`];
      $('ct-d-fine').textContent = t.fine;
    }
    legend.hidden = true; file.hidden = false; land(file);
    walk(city);
    game(`map-open-${city}`);
    quest.on(city);
    if (focus) {
      $('ct-d-h').focus({ preventScroll: true });
      // on a phone the dossier sits under the map: bring it into view
      if (!matchMedia('(min-width:1100px)').matches) file.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
    }
  };
  const reset = () => {
    const was = open; open = null;
    pins.forEach((b) => b.setAttribute('aria-pressed', 'false')); light(null);
    file.hidden = true; legend.hidden = false; land(legend);
    cancelAnimationFrame(walking); if (kuro) kuro.classList.remove('is-on');
    if (was) document.querySelector(`.ct-city[data-city="${was}"] .ct-pin`).focus();
  };
  pins.forEach((b) => {
    const city = b.closest('.ct-city').dataset.city;
    b.addEventListener('click', () => (open === city ? reset() : show(city, true)));
    // a preview while pointing or tabbing: the route lights, the dossier waits for a choice
    b.addEventListener('pointerenter', () => { if (!open) light(city); });
    b.addEventListener('pointerleave', () => { if (!open) light(null); });
    b.addEventListener('focus', () => { if (!open) light(city); });
    b.addEventListener('blur', () => { if (!open) light(null); });
  });
  $('ct-d-back').addEventListener('click', reset);
  const replay = $('ct-replay'); if (replay) replay.addEventListener('click', () => quest.start(true));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) reset(); });
  // taking a store's door stamps the passport
  $('ct-d-go').addEventListener('click', (e) => stamp(e.currentTarget.dataset.city));
  document.querySelectorAll('.ct-log > [data-city]').forEach((li) => li.querySelectorAll('a[target="_blank"]').forEach((a) => {
    a.href = storeHref(li.dataset.city); a.addEventListener('click', () => stamp(li.dataset.city));
  }));
  // a link may name a city: /carte/?city=oran opens its file
  const asked = q.get('city');
  if (CITIES.includes(asked) || (asked === 'djanet' && stamps.length === 4)) show(asked, false);
  // (2026-11-29 review) the first-visit tour waits for the map: the box opened over the hero's art and caption on
  // a phone; it now opens once the map's top has come up past the screen's middle (at once where it already has)
  else if (stamps.length === 4) quest.found();
  else if ('IntersectionObserver' in window && map) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); quest.first(); } }, { rootMargin: '0px 0px -50% 0px' });
    io.observe(map);
  } else quest.first();
})();
