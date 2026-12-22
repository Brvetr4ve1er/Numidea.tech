/* /comptoir/: the counter. Draws the shop from the catalog GET /api/pay serves (api/_shop.js), keeps the bag,
   and sends it to PayPal through POST /api/pay. The server prices the bag again from its own list; the figures
   here are for display only. A signed quote link (?ref=Q-…&sig=…) turns the page into that contract.
   Language: ?lang=en|ar (French by default). */
(() => {
  const T = {
    fr: {
      title: 'Le comptoir · Numedia Labs', skip: 'Aller aux articles', home: '← Numedia Labs', kicker: 'Boutique · prix fixes', h: 'Le comptoir',
      say0: 'Choisis ton butin. Kūro tient la caisse.', sayAdd: 'Bon choix. Dans le sac.', sayCombo: 'COMBO ! −5 000 DA, Kūro offre la remise.',
      sayLvl: 'Niveau atteint : l’acompte 40\u00a0% est débloqué.', sayEmpty: 'Sac vidé. On recommence ?', sayPaid: 'Le sceau est posé. Merci !',
      pick: 'Les étals', all: 'Tout', cats: { services: 'Services', cours: 'Cours', produits: 'Produits' },
      fams: { marque: ['Identité', 'Le visage d’une marque : logo, mascotte, illustration.'], ecrans: ['Écrans', 'Sites et apps : la maquette avant le code, ou l’audit de ce qui existe.'],
        reseaux: ['Réseaux et pitch', 'Ce qu’on publie et ce qu’on présente.'], imprime: ['Imprimé', 'Ce qui se tient en main : papier, boîte, stickers.'],
        argent: ['L’argent, sans jargon', 'Un appel, une mise en place ou des guides pour tes comptes de freelance.'] },
      lead: (a, b, u) => `Livré en ${a === b ? a : `${a} à ${b}`} ${u === 'd' ? 'jours' : b > 1 ? 'semaines' : 'semaine'}`, upTo: (n) => `Jusqu’à ${n} au sac`,
      rar: { common: 'Commun', rare: 'Rare', epic: 'Épique' },
      add: 'Ajouter', remove: 'Retirer', inBag: 'Dans le sac', less: 'Un de moins', more: 'Un de plus',
      live: (n, tot) => (n ? `Sac : ${n} article${n > 1 ? 's' : ''}, total ${tot}` : 'Ton sac est vide'), bag: 'Ton sac', empty: 'Ton sac est vide. Ajoute un article pour commencer.', total: 'Total',
      lvl: (n) => `Encore ${n} pour débloquer l’acompte 40\u00a0%`, lvlMax: 'Acompte 40\u00a0% débloqué',
      codeL: 'Un code de la Lanterne ?', codeGo: 'Appliquer', codeOff: 'Retirer le code', codeBad: 'Ce code n’existe pas au comptoir.', codeOk: (pct) => `Code accepté : −${pct} % sur le sac. Une fois par client, Kūro vérifie à la commande.`, sayCode: 'Code de la Lanterne ! Kūro baisse le prix.',
      combo: 'Combo départ', hint: (x, off) => `Ajoute « ${x} » : combo débloqué, −${off}.`,
      meth: {
        paypal: ['PayPal ou carte bancaire', 'Immédiat, sur la page sécurisée de PayPal. Visa, Mastercard ou compte PayPal.'],
        link: ['PayPal ou carte bancaire', 'Sur PayPal.me, le montant déjà rempli. Visa, Mastercard ou compte PayPal.'],
        ccp: ['CCP · BaridiMob', 'En dinars, depuis l’Algérie. Tu paies, tu envoies le reçu sur WhatsApp.'],
        wire: ['Virement bancaire', 'Depuis l’étranger, IBAN ou SWIFT. Compte 1 à 3 jours ouvrés.'],
      },
      waGoX: (a) => `Envoyer le bon (${a}) sur WhatsApp`, lock: 'Coche la case ci-dessus pour débloquer le paiement.',
      route: 'Comment régler', routes: { paypal: 'PayPal · carte', ccp: 'CCP · BaridiMob', wire: 'Virement € / $' },
      order: 'Bon de commande', waGo: 'Envoyer le bon sur WhatsApp', copy: 'Copier le bon', terms: 'Conditions de vente et remboursements', copied: 'Bon copié ✓',
      ppGo: (a) => `Payer ${a} sur PayPal`,
      steps: {
        ccp: (a) => ['Envoie le bon sur WhatsApp.', 'Kūro répond avec le RIP CCP et le numéro BaridiMob.', `Paie ${a} et renvoie la photo du reçu : le travail démarre.`],
        wire: (a) => ['Envoie le bon sur WhatsApp.', 'Kūro répond avec les coordonnées bancaires (IBAN, SWIFT) et la facture.', `Vire ${a} : le travail démarre à réception.`],
        link: (a) => [`Paie ${a} sur PayPal : le montant est déjà rempli.`, 'Envoie le bon sur WhatsApp pour relier le paiement à ta commande.'],
      },
      fineR: {
        ccp: 'En dinars, sans conversion : le prix de la carte, tel quel.',
        wire: 'Depuis l’étranger. Montant converti au taux du site : 1 € = 152 DA, 1 $ = 136 DA.',
        link: 'Carte bancaire ou compte PayPal. Tu paies chez PayPal ; nous ne voyons jamais tes données de carte.',
      },
      edu: 'De l’éducation : ni conseil financier ni conseil en placement.', okStart: 'Je demande que le travail commence dès la confirmation, et je reconnais perdre mon droit de rétractation dès qu’il a commencé.', okNeed: 'Coche la case au-dessus des boutons pour continuer.', okLine: 'Démarrage dès confirmation demandé ; renonciation à la rétractation une fois le travail commencé : acceptée.',
      waOrder: (ref, lines, tot, due, route) => `Salam ! Commande ${ref} au comptoir :\n${lines}\nTotal : ${tot}\n${due}\nRèglement : ${route}`,
      cur: 'Devise', part: 'Régler', full: 'Tout régler', deposit: 'Acompte 40\u00a0%',
      due: (a, p) => (p === 'deposit' ? `Acompte aujourd’hui : ${a}` : `À régler : ${a}`),
      pay: 'Payer avec PayPal', payX: (a) => `Payer ${a} avec PayPal`, busy: 'Ouverture de PayPal…',
      waDA: 'Payer en dinars · WhatsApp', see: 'Voir le sac',
      waMsg: (lines, tot) => `Salam ! Je voudrais commander au comptoir :\n${lines}\nTotal : ${tot}\nPaiement en dinars (CCP ou BaridiMob).`,
      fine: 'Carte bancaire ou compte PayPal. Vous validez chez PayPal ; nous ne voyons jamais vos données de carte. En dinars : CCP ou BaridiMob, le reçu part sur WhatsApp.',
      sandbox: 'Mode test (sandbox) : aucun argent réel ne circule.',
      offline: 'Le paiement en ligne n’est pas disponible pour le moment. Commandez en dinars sur WhatsApp, ou écrivez-nous.',
      down: 'Le comptoir ne répond pas pour le moment. Écrivez-nous sur WhatsApp : on prend la commande à la main.',
      sayWa: 'Le paiement en ligne arrive. En attendant, chaque article se commande sur WhatsApp : Kūro répond.',
      cancel: 'Paiement annulé : rien n’a été débité. Ton sac t’attend.',
      wait: 'Confirmation du paiement…', fail: 'Le paiement n’a pas abouti et rien n’a été débité. Réessaie, ou écris-nous.',
      doneK: 'Butin obtenu', paid: 'Paiement reçu. Kūro a posé le sceau : on se met au travail. Un reçu PayPal arrive par e-mail, et on vous écrit sous 24 h.',
      qk: 'Contrat · paiement', ref: 'Devis', stage: 'Étape', amount: 'Montant',
      p_deposit: 'Acompte 40\u00a0%', p_balance: 'Solde 60 %', p_full: 'Paiement complet',
      ready: 'Vérifiez le devis et le montant, puis réglez en une minute.',
      expired: 'Ce lien de paiement a expiré ou a été modifié. Demandez-nous un nouveau lien sur WhatsApp.',
      da: 'DA',
    },
    en: {
      title: 'The counter · Numedia Labs', skip: 'Skip to the items', home: '← Numedia Labs', kicker: 'Shop · fixed prices', h: 'The counter',
      say0: 'Pick your loot. Kūro runs the till.', sayAdd: 'Good pick. In the bag.', sayCombo: 'COMBO! −5,000 DA, on Kūro.',
      sayLvl: 'Level up: the 40% deposit is unlocked.', sayEmpty: 'Bag emptied. Again?', sayPaid: 'Seal stamped. Thank you!',
      pick: 'The stalls', all: 'All', cats: { services: 'Services', cours: 'Lessons', produits: 'Products' },
      fams: { marque: ['Identity', 'The face of a brand: logo, mascot, illustration.'], ecrans: ['Screens', 'Sites and apps: the mock-up before the code, or an audit of what exists.'],
        reseaux: ['Social and pitch', 'What you post and what you present.'], imprime: ['Print', 'Things you hold: paper, boxes, stickers.'],
        argent: ['Money, minus the jargon', 'A call, a guided setup or guides for your freelance accounts.'] },
      lead: (a, b, u) => `Delivered in ${a === b ? a : `${a}–${b}`} ${u === 'd' ? 'days' : b > 1 ? 'weeks' : 'week'}`, upTo: (n) => `Up to ${n} in the bag`,
      rar: { common: 'Common', rare: 'Rare', epic: 'Epic' },
      add: 'Add', remove: 'Remove', inBag: 'In the bag', less: 'One fewer', more: 'One more',
      live: (n, tot) => (n ? `Bag: ${n} item${n > 1 ? 's' : ''}, total ${tot}` : 'Your bag is empty'), bag: 'Your bag', empty: 'Your bag is empty. Add an item to start.', total: 'Total',
      lvl: (n) => `${n} more to unlock the 40% deposit`, lvlMax: '40% deposit unlocked',
      codeL: 'A Lantern code?', codeGo: 'Apply', codeOff: 'Remove the code', codeBad: 'The counter doesn’t know this code.', codeOk: (pct) => `Code accepted: −${pct}% off the bag. Once per client, Kūro checks it on the order.`, sayCode: 'Lantern code! Kūro drops the price.',
      combo: 'Starter combo', hint: (x, off) => `Add “${x}”: combo unlocked, −${off}.`,
      meth: {
        paypal: ['PayPal or bank card', 'Instant, on PayPal’s secure page. Visa, Mastercard or a PayPal account.'],
        link: ['PayPal or bank card', 'On PayPal.me, the amount already filled in. Visa, Mastercard or a PayPal account.'],
        ccp: ['CCP · BaridiMob', 'In dinars, from Algeria. Pay, then send the receipt on WhatsApp.'],
        wire: ['Bank transfer', 'From abroad, IBAN or SWIFT. Allow 1 to 3 business days.'],
      },
      waGoX: (a) => `Send the order (${a}) on WhatsApp`, lock: 'Tick the box above to unlock payment.',
      route: 'How to pay', routes: { paypal: 'PayPal · card', ccp: 'CCP · BaridiMob (DZD)', wire: 'Bank transfer € / $' },
      order: 'Order ref', waGo: 'Send the order on WhatsApp', copy: 'Copy the order', terms: 'Terms of sale and refunds', copied: 'Order copied ✓',
      ppGo: (a) => `Pay ${a} on PayPal`,
      steps: {
        ccp: (a) => ['Send the order on WhatsApp.', 'Kūro replies with the CCP account and the BaridiMob number.', `Pay ${a} and send back a photo of the receipt: work starts.`],
        wire: (a) => ['Send the order on WhatsApp.', 'Kūro replies with the bank details (IBAN, SWIFT) and the invoice.', `Transfer ${a}: work starts when it lands.`],
        link: (a) => [`Pay ${a} on PayPal: the amount is already filled in.`, 'Send the order on WhatsApp so we can match the payment to it.'],
      },
      fineR: {
        ccp: 'In dinars, no conversion: the carte price as it stands.',
        wire: 'From abroad. Converted at the site’s rate: €1 = 152 DA, $1 = 136 DA.',
        link: 'Card or PayPal account. You pay on PayPal; we never see your card details.',
      },
      edu: 'Education: not financial or investment advice.', okStart: 'I ask for the work to start as soon as the order is confirmed, and I acknowledge that I lose my right of withdrawal once it has started.', okNeed: 'Tick the box above the buttons to continue.', okLine: 'Start on confirmation requested; withdrawal waived once work has started: accepted.',
      waOrder: (ref, lines, tot, due, route) => `Hello! Order ${ref} from the counter:\n${lines}\nTotal: ${tot}\n${due}\nPaying by: ${route}`,
      cur: 'Currency', part: 'Pay', full: 'Pay in full', deposit: '40% deposit',
      due: (a, p) => (p === 'deposit' ? `Deposit today: ${a}` : `To pay: ${a}`),
      pay: 'Pay with PayPal', payX: (a) => `Pay ${a} with PayPal`, busy: 'Opening PayPal…',
      waDA: 'Pay in dinars · WhatsApp', see: 'See the bag',
      waMsg: (lines, tot) => `Hello! I'd like to order from the counter:\n${lines}\nTotal: ${tot}\nPaying in dinars (CCP or BaridiMob).`,
      fine: 'Card or PayPal account. You confirm on PayPal; we never see your card details. In dinars: CCP or BaridiMob, the receipt goes over WhatsApp.',
      sandbox: 'Test mode (sandbox): no real money moves.',
      offline: 'Online payment is not available right now. Order in dinars on WhatsApp, or write to us.',
      down: 'The counter is not answering right now. Write to us on WhatsApp and we take the order by hand.',
      sayWa: 'Online payment is on its way. Meanwhile, every item can be ordered on WhatsApp: Kūro answers.',
      cancel: 'Payment cancelled: nothing was charged. Your bag is waiting.',
      wait: 'Confirming the payment…', fail: 'The payment did not go through and nothing was charged. Try again, or write to us.',
      doneK: 'Loot secured', paid: 'Payment received. Kūro stamped the seal: work starts now. A PayPal receipt is on its way by email, and we write to you within 24 h.',
      qk: 'Contract · payment', ref: 'Quote', stage: 'Stage', amount: 'Amount',
      p_deposit: '40% deposit', p_balance: '60% balance', p_full: 'Full payment',
      ready: 'Check the quote and the amount, then pay in a minute.',
      expired: 'This payment link has expired or was changed. Ask us for a new one on WhatsApp.',
      da: 'DA',
    },
    ar: {
      title: 'الكونتوار · Numedia Labs', skip: 'انتقل إلى المنتجات', home: 'Numedia Labs →', kicker: 'متجر · أسعار ثابتة', h: 'الكونتوار',
      say0: 'اختر غنيمتك. كورو على الصندوق.', sayAdd: 'اختيار موفّق. في الحقيبة.', sayCombo: 'كومبو! ⁦−5 000 DA⁩ هدية من كورو.',
      sayLvl: 'مستوى جديد: العربون ⁦40\u00a0%⁩ متاح الآن.', sayEmpty: 'أُفرغت الحقيبة. نبدأ من جديد؟', sayPaid: 'خُتم العقد. شكرًا لك!',
      pick: 'الأكشاك', all: 'الكل', cats: { services: 'خدمات', cours: 'دروس', produits: 'منتجات' },
      fams: { marque: ['الهوية', 'وجه العلامة: شعار، شخصية، رسم.'], ecrans: ['الشاشات', 'مواقع وتطبيقات: النموذج قبل البرمجة، أو تدقيق ما هو موجود.'],
        reseaux: ['التواصل والعرض', 'ما تنشره وما تقدّمه.'], imprime: ['المطبوعات', 'ما يُمسك باليد: ورق، علبة، ملصقات.'],
        argent: ['المال بلا تعقيد', 'مكالمة أو إعداد مرافَق أو أدلة لحسابات المستقل.'] },
      lead: (a, b, u) => `التسليم خلال ${a === b ? a : `${a}–${b}`} ${u === 'd' ? 'أيام' : 'أسبوع'}`, upTo: (n) => `حتى ${n} في الحقيبة`,
      rar: { common: 'عادي', rare: 'نادر', epic: 'ملحمي' },
      add: 'أضف', remove: 'أزل', inBag: 'في الحقيبة', less: 'واحد أقل', more: 'واحد أكثر',
      live: (n, tot) => (n ? `الحقيبة: عدد العناصر ${n}، المجموع ${tot}` : 'حقيبتك فارغة'), bag: 'حقيبتك', empty: 'حقيبتك فارغة. أضف منتجًا للبدء.', total: 'المجموع',
      lvl: (n) => `بقي ⁦${n}⁩ لفتح العربون ⁦40\u00a0%⁩`, lvlMax: 'العربون ⁦40\u00a0%⁩ متاح',
      codeL: 'لديك رمز من الفانوس؟', codeGo: 'تطبيق', codeOff: 'إزالة الرمز', codeBad: 'هذا الرمز غير موجود في الكونتوار.', codeOk: (pct) => `قُبل الرمز: خصم ⁦${pct}٪⁩ على الحقيبة. مرة واحدة لكل عميل، ويتحقق كورو عند الطلب.`, sayCode: 'رمز الفانوس! كورو يخفّض السعر.',
      combo: 'كومبو الانطلاق', hint: (x, off) => `أضف «${x}»: يُفتح الكومبو، ⁦−${off}⁩.`,
      meth: {
        paypal: ['PayPal أو بطاقة بنكية', 'فوري، على صفحة PayPal الآمنة. Visa أو Mastercard أو حساب PayPal.'],
        link: ['PayPal أو بطاقة بنكية', 'على PayPal.me، والمبلغ مُعبّأ مسبقًا. Visa أو Mastercard أو حساب PayPal.'],
        ccp: ['CCP · بريدي موب', 'بالدينار، من الجزائر. ادفع ثم أرسل الوصل على واتساب.'],
        wire: ['تحويل بنكي', 'من الخارج، IBAN أو SWIFT. من يوم إلى 3 أيام عمل.'],
      },
      waGoX: (a) => `أرسل الطلب (⁦${a}⁩) على واتساب`, lock: 'ضع علامة في الخانة أعلاه لتفعيل الدفع.',
      route: 'طريقة الدفع', routes: { paypal: 'PayPal · بطاقة', ccp: 'CCP · بريدي موب', wire: 'تحويل بنكي € / $' },
      order: 'رقم الطلب', waGo: 'أرسل الطلب عبر واتساب', copy: 'انسخ الطلب', terms: 'شروط البيع والاسترداد', copied: 'نُسخ الطلب ✓',
      ppGo: (a) => `ادفع \u2066${a}\u2069 على PayPal`,
      steps: {
        ccp: (a) => ['أرسل الطلب عبر واتساب.', 'يردّ كورو برقم حساب CCP ورقم بريدي موب.', `ادفع \u2066${a}\u2069 وأرسل صورة الوصل: يبدأ العمل.`],
        wire: (a) => ['أرسل الطلب عبر واتساب.', 'يردّ كورو بالبيانات البنكية (IBAN، SWIFT) والفاتورة.', `حوّل \u2066${a}\u2069: يبدأ العمل عند الاستلام.`],
        link: (a) => [`ادفع \u2066${a}\u2069 على PayPal: المبلغ مُعبّأ مسبقًا.`, 'أرسل الطلب عبر واتساب لنربط الدفع بطلبك.'],
      },
      fineR: {
        ccp: 'بالدينار، دون تحويل: سعر القائمة كما هو.',
        wire: 'من الخارج. المبلغ محوَّل بسعر الموقع: \u20661 € = 152 DA، 1 $ = 136 DA\u2069.',
        link: 'بطاقة بنكية أو حساب PayPal. تدفع لدى PayPal، ولا نرى بيانات بطاقتك أبدًا.',
      },
      edu: 'تعليم فقط: ليس استشارة مالية ولا استثمارية.', okStart: 'أطلب أن يبدأ العمل فور تأكيد الطلب، وأُقرّ بأنني أفقد حقّي في العدول بمجرد بدئه.', okNeed: 'ضع علامة في الخانة فوق الأزرار للمتابعة.', okLine: 'طُلب البدء فور التأكيد؛ التنازل عن العدول بمجرد بدء العمل: مقبول.',
      waOrder: (ref, lines, tot, due, route) => `السلام عليكم! الطلب ${ref} من الكونتوار:\n${lines}\nالمجموع: ${tot}\n${due}\nطريقة الدفع: ${route}`,
      cur: 'العملة', part: 'الدفع', full: 'الدفع الكامل', deposit: 'عربون ⁦40\u00a0%⁩',
      due: (a, p) => (p === 'deposit' ? `العربون اليوم: ⁦${a}⁩` : `المبلغ المستحق: ⁦${a}⁩`),
      pay: 'ادفع عبر PayPal', payX: (a) => `ادفع ⁦${a}⁩ عبر PayPal`, busy: 'جارٍ فتح PayPal…',
      waDA: 'ادفع بالدينار · واتساب', see: 'الحقيبة',
      waMsg: (lines, tot) => `السلام عليكم! أريد الطلب من الكونتوار:\n${lines}\nالمجموع: ${tot}\nالدفع بالدينار (CCP أو بريدي موب).`,
      fine: 'بطاقة بنكية أو حساب PayPal. تؤكّد الدفع لدى PayPal، ولا نرى بيانات بطاقتك أبدًا. بالدينار: CCP أو بريدي موب، والإيصال عبر واتساب.',
      sandbox: 'وضع تجريبي (sandbox): لا تتحرك أموال حقيقية.',
      offline: 'الدفع عبر الإنترنت غير متاح حاليًا. اطلب بالدينار على واتساب، أو راسلنا.',
      down: 'الكونتوار لا يستجيب حاليًا. راسلنا على واتساب ونأخذ طلبك يدويًا.',
      sayWa: 'الدفع عبر الإنترنت قريبًا. في الأثناء، كل منتج يُطلب عبر واتساب: كورو يردّ.',
      cancel: 'أُلغي الدفع: لم يُخصم أي مبلغ. حقيبتك بانتظارك.',
      wait: 'جارٍ تأكيد الدفع…', fail: 'لم يتم الدفع ولم يُخصم أي مبلغ. أعد المحاولة، أو راسلنا.',
      doneK: 'الغنيمة لك', paid: 'تم استلام الدفع. ختم كورو العقد: نبدأ العمل الآن. يصلك إيصال PayPal عبر البريد، ونراسلك خلال 24 ساعة.',
      qk: 'عقد · دفع', ref: 'عرض السعر', stage: 'المرحلة', amount: 'المبلغ',
      p_deposit: 'عربون ⁦40\u00a0%⁩', p_balance: 'الباقي ⁦60 %⁩', p_full: 'الدفع الكامل',
      ready: 'تحقّق من عرض السعر والمبلغ، ثم ادفع في دقيقة.',
      expired: 'انتهت صلاحية رابط الدفع هذا أو تم تعديله. اطلب منا رابطًا جديدًا على واتساب.',
      da: 'دج',
    },
  };

  const q = new URLSearchParams(location.search);
  const lang = T[q.get('lang')] ? q.get('lang') : 'fr';
  const t = T[lang];
  /* the numbered order and Encre (2026-12-21, steps 4 and 5 of the owner's plan): api/order.js saves the bag before
     WhatsApp opens, and a passeport's Encre (assets/passeport.js) takes up to api/_shop.js ENCRE.cap off the bag */
  const E = {
    fr: { line: (n) => `✦ Encre · ${n}`, off: 'Ne pas utiliser', on: 'Utiliser mon Encre', hint: (pct) => `Ton Encre de la Lanterne paie jusqu’à ${pct} % du sac. Garde ta partie avec un passeport →`,
      wa: (n, da) => `✦ Encre utilisée : ${n} (−${da})`, track: (u) => `Suivi de la commande : ${u}`, saved: 'Commande enregistrée.', gone: 'Ton Encre a changé entre-temps : la commande part sans elle.',
      vk: 'Commande', vst: { new: 'Reçue · on te répond sur WhatsApp', confirmed: 'Confirmée', paid: 'Payée', done: 'Livrée', cancelled: 'Annulée' }, vtot: 'Total', vdue: 'À régler', vnone: 'Cette commande est introuvable. Vérifie le lien reçu sur WhatsApp.', vback: 'Retour au comptoir' },
    en: { line: (n) => `✦ Encre · ${n}`, off: 'Don’t use', on: 'Use my Encre', hint: (pct) => `Your Lantern Encre pays up to ${pct}% of the bag. Keep your game with a passport →`,
      wa: (n, da) => `✦ Encre used: ${n} (−${da})`, track: (u) => `Order tracking: ${u}`, saved: 'Order saved.', gone: 'Your Encre changed meanwhile: the order goes without it.',
      vk: 'Order', vst: { new: 'Received · we answer on WhatsApp', confirmed: 'Confirmed', paid: 'Paid', done: 'Delivered', cancelled: 'Cancelled' }, vtot: 'Total', vdue: 'To pay', vnone: 'This order cannot be found. Check the link from WhatsApp.', vback: 'Back to the counter' },
    ar: { line: (n) => `✦ الحبر · ${n}`, off: 'لا تستخدمه', on: 'استخدم حبري', hint: (pct) => `حبر الفانوس يدفع حتى ${pct}٪ من الحقيبة. احفظ لعبتك بجواز سفر ←`,
      wa: (n, da) => `✦ الحبر المستخدم: ${n} (−${da})`, track: (u) => `تتبّع الطلب: ${u}`, saved: 'سُجّل الطلب.', gone: 'تغيّر حبرك في الأثناء: يُرسل الطلب بدونه.',
      vk: 'الطلب', vst: { new: 'استُلم · نجيبك على واتساب', confirmed: 'مؤكَّد', paid: 'مدفوع', done: 'مُسلَّم', cancelled: 'ملغى' }, vtot: 'المجموع', vdue: 'للدفع', vnone: 'لا يوجد هذا الطلب. تحقّق من الرابط في واتساب.', vback: 'العودة إلى الكونتوار' },
  }[lang];
  const $ = (id) => document.getElementById(id);
  // French spaces before : ; ! ? » and after « never break a line (« Appel… jargon » put its » alone on the next line)
  const nb = (x) => (lang === 'fr' ? String(x).replace(/ (?=[:;!?»])/g, '\u00a0').replace(/« /g, '«\u00a0') : x);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = nb(text); return e; };
  const track = (what) => { try { window.numideaGame && window.numideaGame(`shop-${what}`); } catch { /* analytics never blocks */ } };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WA = 'https://wa.me/213672412578';

  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = t.title;
  document.querySelectorAll('[data-t]').forEach((n) => { if (typeof t[n.dataset.t] === 'string') n.textContent = t[n.dataset.t]; });
  const termsA = document.querySelector('.c-terms'); if (termsA) termsA.href = 'conditions/#' + lang;
  $('c-off').hidden = true;

  // Arabic groups thousands with a space like the Studio's carte (70 000 دج), not ar-DZ's dot, which reads as a decimal
  const locale = lang === 'en' ? 'en-US' : 'fr-FR';
  const nf = new Intl.NumberFormat(locale);
  // fr-FR groups with a narrow no-break space the condensed display face does not draw
  const sp = (x) => x.replace(/\u202f/g, '\u00a0');
  const fmtDA = (n) => sp(`${nf.format(n)} ${t.da}`);
  const fmtCur = (n, cur) => sp(new Intl.NumberFormat(locale, { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(n));
  const msg = (text, err) => { const m = $('c-msg'); m.hidden = false; m.textContent = text; m.className = err ? 'c-msg is-err' : 'c-msg'; };
  const say = (text) => { const b = $('c-say'); b.textContent = text; if (still) return; b.classList.remove('is-new'); void b.offsetWidth; b.classList.add('is-new'); };
  const post = (body) => fetch('/api/pay', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const status = () => fetch('/api/pay').then((r) => r.json());

  /* ---------- back from PayPal: capture once, then the seal ---------- */
  const token = q.get('token');
  if (q.has('done') && token) {
    msg(t.wait);
    post({ op: 'capture', token }).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then(() => {
      $('c-msg').hidden = true;
      $('c-done').hidden = false;
      say(t.sayPaid);
      track('paid');
      try { sessionStorage.removeItem('comptoir-bag'); } catch { /* storage may be off */ }
      // drop the token so a reload does not look like a fresh return
      history.replaceState(null, '', `${location.pathname}?${new URLSearchParams(lang === 'fr' ? {} : { lang })}`);
    }).catch(() => { msg(t.fail, true); track('fail'); start(); });
    return;
  }
  start();

  function start() {
    const f = { ref: q.get('ref'), part: q.get('part'), amt: q.get('amt'), cur: q.get('cur'), exp: q.get('exp'), sig: q.get('sig') };
    const quote = /^Q-\d{4}-\d{3,4}$/.test(f.ref || '') && ['deposit', 'balance', 'full'].includes(f.part) && /^\d{1,6}\.\d{2}$/.test(f.amt || '')
      && ['EUR', 'USD'].includes(f.cur) && /^\d{10}$/.test(f.exp || '') && !!f.sig;
    if (/^N-\d{8}-[A-Z0-9]{4}$/.test(q.get('order') || '') && /^[A-Za-z0-9]{12}$/.test(q.get('k') || '')) orderView(q.get('order'), q.get('k'));
    else if (quote) quoteMode(f); else shop();
  }

  /* ---------- the buyer's link to a saved order: /comptoir/?order=<ref>&k=<key> ---------- */
  function orderView(ref, k) {
    const box = $('c-msg');
    const names = fetch('catalog.json').then((r) => r.json()).then((j) => Object.fromEntries(j.catalog.items.map((i) => [i.id, i.n[lang] || i.n.fr]))).catch(() => ({}));
    Promise.all([fetch(`/api/order?ref=${encodeURIComponent(ref)}&k=${encodeURIComponent(k)}`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))), names]).then(([o, N]) => {
      box.hidden = false; box.className = 'c-msg c-order-view'; box.textContent = '';
      const nf2 = new Intl.NumberFormat(locale), da = (n) => `${nf2.format(n)} ${t.da}`.replace(/\u202f/g, '\u00a0');
      box.append(el('strong', '', `${E.vk} ${o.ref}`), document.createElement('br'), el('span', '', E.vst[o.status] || o.status));
      const ul = el('ul', 'c-sum');
      o.lines.forEach((l) => ul.append(el('li', '', `${N[l.id] || l.id}${l.qty > 1 ? ` ×${l.qty}` : ''} · ${da(l.da)}`)));
      if (o.code) ul.append(el('li', 'is-combo', `◆ ${o.code.id} · −${da(-o.code.da)}`));
      if (o.encre) ul.append(el('li', 'is-combo', `${E.line(nf2.format(o.encre.used))} · −${da(-o.encre.da)}`));
      ul.append(el('li', '', `${E.vtot} · ${da(o.totalDA)}`), el('li', '', `${E.vdue} · ${da(o.dueDA)}`));
      const back = el('a', '', E.vback); back.href = location.pathname + (lang === 'fr' ? '' : `?lang=${lang}`);
      box.append(ul, back);
      box.focus();
      track('order-view');
    }).catch(() => { msg(E.vnone, true); shop(); });
  }

  /* ---------- a signed quote ---------- */
  function quoteMode(f) {
    $('c-quote').hidden = false;
    document.querySelector('.c-skip').setAttribute('href', '#c-h-quote');
    $('c-qref').textContent = f.ref;
    $('c-qpart').textContent = t[`p_${f.part}`];
    $('c-qamt').textContent = new Intl.NumberFormat(locale, { style: 'currency', currency: f.cur }).format(+f.amt);
    $('c-say').textContent = t.ready;
    if (+f.exp * 1000 < Date.now()) { msg(t.expired, true); track('expired'); return; }
    if (q.has('cancel')) msg(t.cancel);
    status().then((s) => {
      if (!s.ready) { msg(t.offline, true); return; }
      $('c-qact').hidden = false;
      track('quote-view');
    }).catch(() => msg(t.offline, true));
    const btn = $('c-qpay');
    btn.addEventListener('click', () => {
      if (!$('c-qok').checked) { msg(t.okNeed, true); $('c-qok').focus(); return; }
      checkout(btn, { op: 'create', lang, startOk: true, ...f }, t.pay);
    });
  }

  /* ---------- the shop ---------- */
  /* the shop. When /api/pay does not answer (or answers without its list), the catalogue is the build's copy of
     the same list (comptoir/catalog.json, scripts/build-comptoir.mjs) with PayPal off: the shop stays open, every
     item with its own WhatsApp order button (owner's audit, 2026-11-28: « ne répond pas » read as a closed shop) */
  const fromBuild = () => fetch('catalog.json').then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((j) => ({ ready: false, paylink: null, catalog: j.catalog }));
  function shop() {
    status().then((s) => (s && s.catalog ? s : Promise.reject(new Error('catalog')))).catch(() => fromBuild()).then((s) => {
      if (!s.catalog) throw new Error('catalog');
      draw(s.catalog, s);
    }).catch(() => {
      msg(t.down, true);
      document.querySelector('.c-skip').setAttribute('href', '#c-msg');
      $('c-say').textContent = t.down;
      track('down');
    });
  }

  function draw(cat, s) {
    const items = cat.items, byId = Object.fromEntries(items.map((i) => [i.id, i]));
    const byHand = !s.ready && !s.paylink;   // no online payment yet: the counter sells over WhatsApp
    const bag = new Map();
    let tab = 'all', cur = lang === 'en' ? 'USD' : 'EUR', part = 'full', lastTotal = 0, hadCombo = false, hadLvl = false, route = null, ref = null, code = null;
    try {
      const saved = JSON.parse(sessionStorage.getItem('comptoir-bag') || 'null');
      if (saved && Array.isArray(saved.bag)) saved.bag.forEach(([id, n]) => { if (byId[id] && Number.isInteger(n) && n >= 1 && n <= byId[id].max) bag.set(id, n); });
      if (saved && cat.fx[saved.cur]) cur = saved.cur;
      if (saved && /^N-\d{8}-[A-Z0-9]{4}$/.test(saved.ref || '')) ref = saved.ref;
      if (saved && typeof saved.code === 'string') code = saved.code;
    } catch { /* storage may be off */ }

    // ?add=<id>[*n][,<id>[*n]…]: a carte card or the console's receipt, put in the bag (an item already there keeps its count)
    let add = null;
    for (const part of (q.get('add') || '').split(',').slice(0, 8)) {
      const [id, k] = part.split('*'), i = byId[id], n = k === undefined ? 1 : Number(k);
      if (!i || !Number.isInteger(n) || n < 1 || n > i.max) continue;
      if (!bag.has(i.id)) bag.set(i.id, n);
      add = add || i;
    }
    // the game's codes, as the server knows them: a code is applied only if it is on this list (api/_shop.js CODES)
    const codes = Object.fromEntries((cat.codes || []).map((c) => [c.id, c]));
    const codeOf = (v) => { const c = String(v || '').trim().toUpperCase(); return codes[c] ? c : null; };
    const fromLink = codeOf(q.get('code'));
    code = fromLink || codeOf(code);
    // where the bag came from (a Lanterne book, the shelf…): one count per landing, as /go/game/shop-from-<src>
    const src = q.get('from');
    if (add && src && /^[a-z]{2,10}$/.test(src)) track(`from-${src}`);
    const name = (i) => i.n[lang] || i.n.fr;
    /* the numbered order and Encre: orderReady once /api/order says the database answers; wallet from the passeport */
    const RATE = cat.encre || null;
    let orderReady = false, wallet = 0, useEncre = true;
    const ppCode = () => { try { return localStorage.getItem('numidea-passeport') || ''; } catch { return ''; } };
    fetch('/api/order').then((r) => r.json()).then((j) => {
      if (!j || !j.ready) return;
      orderReady = true;
      const c = ppCode();
      if (!c || !RATE) { paintBag(); return; }
      return fetch('/api/passeport', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'load', code: c }) })
        .then((r) => (r.ok ? r.json() : null)).then((p) => { if (p && Number.isInteger(p.wallet)) wallet = p.wallet; paintBag(); });
    }).catch(() => { /* no server: the WhatsApp order as before */ });
    /* 2026-12-18 redesign (owner: "horribly illustrated"): every item has its own picture, one of Kūro's navy panels
       already shipped with the courses and case studies (hub/img/studio/*), so no new bytes. FAM: the stall it sits
       on; LEAD: the lead time the Studio's carte states (assets/app.js ESTIMATE DESIGN weeks/days), none for the
       money lessons, which are booked. Keep both in step with api/_shop.js when an item is added. */
    const ART = { 'logo-ess': 'brandc/bk-6', 'logo-sig': 'brandc/bk-7', mascotte: 'brandc/bk-2', illu: 'brandc/bk-5',
      landing: 'nomade/nm-1', site5: 'nomade/nm-2', app10: 'web3c/wk-5', 'audit-x': 'bank/l1-3-240', 'audit-p': 'web3c/wk-2',
      social: 'brandc/bk-3', 'social-a': 'brandc/bk-4', deck: 'brandc/bk-1',
      carte: 'brandc/bk-8', flyer: 'nomade/nm-3', papeterie: 'web3c/wk-4', pack1: 'web3c/wk-3', stickers: 'web3c/wk-7',
      appel: 'bank/l5-1-240', setup: 'nomade/nm-5', pack: 'nomade/nm-8', guides: 'web3c/wk-6' };
    const FAMS = ['marque', 'ecrans', 'reseaux', 'imprime', 'argent'];
    const FAM = { 'logo-ess': 'marque', 'logo-sig': 'marque', mascotte: 'marque', illu: 'marque',
      landing: 'ecrans', site5: 'ecrans', app10: 'ecrans', 'audit-x': 'ecrans', 'audit-p': 'ecrans',
      social: 'reseaux', 'social-a': 'reseaux', deck: 'reseaux',
      carte: 'imprime', flyer: 'imprime', papeterie: 'imprime', pack1: 'imprime', stickers: 'imprime',
      appel: 'argent', setup: 'argent', pack: 'argent', guides: 'argent' };
    // 2026-12-21: read here, after FAM exists (it sat above it: every ?add= link threw and the counter read « ne répond pas »)
    if (add) tab = FAM[add.id] || 'all';
    const LEAD = { 'logo-ess': [1, 2], 'logo-sig': [1, 2], mascotte: [1, 3], illu: [1, 3], landing: [1, 1], site5: [1, 2], app10: [2, 3],
      'audit-x': [1, 1], 'audit-p': [1, 1], social: [1, 2], 'social-a': [1, 2], deck: [1, 2],
      carte: [3, 5, 'd'], flyer: [3, 5, 'd'], papeterie: [3, 5, 'd'], pack1: [1, 3], stickers: [1, 1] };
    const famOf = (i) => FAM[i.id] || (i.cat === 'services' ? 'marque' : 'argent');
    const fxOf = (da, c) => Math.max(1, Math.round(da / cat.fx[c]));

    /* category chips, with counts */
    const tabs = $('c-tabs');
    [['all', items.length], ...FAMS.map((f) => [f, items.filter((i) => famOf(i) === f).length]).filter(([, n]) => n)].forEach(([id, n]) => {
      const b = el('button', 'c-chip');
      b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.tab = id;
      b.append(el('span', '', id === 'all' ? t.all : t.fams[id][0]), el('span', 'c-chip__n c-num', String(n)));
      b.addEventListener('click', () => {
        tab = id; paintTabs(); paintGrid(); track(`tab-${id}`);
        // the chips stay in reach while the stalls scroll: a pick made from below comes back to the first goods
        const top = $('c-h-board').getBoundingClientRect().top;
        if (top < 0) scrollTo({ top: scrollY + top - 8, behavior: 'auto' });
      });
      tabs.append(b);
    });
    // arrow keys move along the radiogroup
    tabs.addEventListener('keydown', (e) => {
      const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (!(e.key in keys)) return;
      e.preventDefault();
      const list = [...tabs.children], i = list.findIndex((b) => b.dataset.tab === tab);
      const step = keys[e.key] * (lang === 'ar' && e.key.startsWith('Arrow') && /Left|Right/.test(e.key) ? -1 : 1);
      const next = list[(i + step + list.length) % list.length];
      next.click(); next.focus();
    });
    function paintTabs() {
      [...tabs.children].forEach((b) => { const on = b.dataset.tab === tab; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; if (on && tabs.scrollWidth > tabs.clientWidth) { const c = tabs.getBoundingClientRect(), k = b.getBoundingClientRect(); tabs.scrollLeft += (k.left + k.width / 2) - (c.left + c.width / 2); } });
    }

    /* the stalls: one shelf per family (all of them under « Tout », one when a chip picks it), each item a row with
       its own picture, its name, its price, its lead time and one labelled button. No rarity tags any more: the
       price already says what « épique » said (owner, 2026-12-18 sweep: "not readable or ergonomic"). */
    const grid = $('c-grid');
    function card(i, newId) {
      const n = bag.get(i.id) || 0;
      const li = el('li', `c-card${n ? ' is-in' : ''}${newId === i.id && !still ? ' is-new' : ''}`);
      li.dataset.id = i.id;
      const art = el('div', 'c-art'), pic = el('img');
      pic.src = `../hub/img/studio/${ART[i.id] || 'web3c/wk-3'}.webp`; pic.alt = ''; pic.loading = 'lazy'; pic.decoding = 'async';
      pic.width = 120; pic.height = 120;
      art.append(pic);
      const b = el('div', 'c-card__b');
      const price = el('p', 'c-price');
      price.append(el('span', 'c-da c-num', fmtDA(i.da)), el('span', 'c-fx c-num', `≈ ${fmtCur(fxOf(i.da, cur), cur)}`));
      b.append(el('h4', 'c-name', name(i)), price);
      const L = LEAD[i.id];
      const meta = [L ? t.lead(L[0], L[1], L[2]) : null, i.max > 1 ? t.upTo(i.max) : null].filter(Boolean);
      meta.forEach((x) => b.append(el('p', 'c-meta', x)));
      const foot = el('div', 'c-card__f');
      if (i.max > 1 && n) {
        const st = el('div', 'c-step');
        const minus = el('button', '', '−'), plus = el('button', '', '+'), out = el('output', 'c-num', String(n));
        minus.type = plus.type = 'button';
        minus.setAttribute('aria-label', `${t.less} · ${name(i)}`); plus.setAttribute('aria-label', `${t.more} · ${name(i)}`);
        plus.disabled = n >= i.max;
        minus.addEventListener('click', () => set(i.id, n - 1, `[data-id="${i.id}"] .c-step button:first-child`));
        plus.addEventListener('click', () => set(i.id, n + 1, `[data-id="${i.id}"] .c-step button:last-child`));
        st.append(minus, out, plus);
        foot.append(st);
      } else {
        // the button says what it does, in words: « Ajouter », then « Dans le sac ✓ » (press again to take it out)
        const add = el('button', 'c-add');
        add.type = 'button';
        add.setAttribute('aria-pressed', String(!!n));
        add.setAttribute('aria-label', `${n ? t.remove : t.add} · ${name(i)}`);
        add.append(el('span', 'c-add__i', n ? '✓' : '+'), el('span', 'c-add__t', n ? t.inBag : t.add));
        add.addEventListener('click', () => set(i.id, n ? 0 : 1, `[data-id="${i.id}"] .c-add, [data-id="${i.id}"] .c-step button:last-child`));
        foot.append(add);
      }
      li.append(art, b, foot);
      return li;
    }
    function paintGrid(newId) {
      grid.textContent = '';
      FAMS.filter((f) => tab === 'all' || tab === f).forEach((f) => {
        // the order the stall announces (FAM's own): mock-ups before audits, logos before the one-off illustration
        const at = Object.keys(FAM), list = items.filter((i) => famOf(i) === f).sort((a, b) => at.indexOf(a.id) - at.indexOf(b.id));
        if (!list.length) return;
        const sec = el('section', 'c-shelf');
        sec.dataset.fam = f;
        sec.setAttribute('aria-labelledby', `c-h-${f}`);
        const head = el('div', 'c-shelf__h'), h = el('h3', 'c-shelf__t', t.fams[f][0]);
        h.id = `c-h-${f}`;
        head.append(h, el('p', 'c-shelf__p', t.fams[f][1]));
        // the lessons' disclaimer, said once for the stall (it was repeated on three cards)
        if (list.some((i) => i.cat === 'cours')) head.append(el('p', 'c-edu', t.edu));
        const ul = el('ul', 'c-row');
        list.forEach((i) => ul.append(card(i, newId)));
        sec.append(head, ul);
        grid.append(sec);
      });
    }

    function set(id, n, refocus) {
      const before = bag.get(id) || 0;
      if (n <= 0) bag.delete(id); else bag.set(id, Math.min(n, byId[id].max));
      if (n > before) { say(t.sayAdd); track(`add-${id}`); }
      paintGrid(n > before && before === 0 ? id : null);
      paintBag();
      if (!bag.size && before) say(t.sayEmpty);
      if (refocus) { const f = grid.querySelector(refocus) || grid.querySelector(`[data-id="${id}"] button`); if (f) f.focus(); }
    }

    /* the bag, priced the way api/_shop.js prices it */
    function quote() {
      const lines = [...bag].map(([id, n]) => ({ id, n, da: byId[id].da * n }));
      const combos = cat.combos.filter((c) => c.needs.every((id) => bag.has(id)));
      const sub = lines.reduce((s, l) => s + l.da, 0) - combos.reduce((s, c) => s + c.off, 0);
      const off = code && lines.length ? { id: code, pct: codes[code].pct, da: Math.round((sub * codes[code].pct) / 100), n: codes[code].n } : null;
      const afterCode = sub - (off ? off.da : 0);
      // Encre, as api/_shop.js price() takes it: the wallet up to the cap, in whole Encre, nothing under the minimum
      let encre = null;
      if (RATE && orderReady && useEncre && wallet > 0 && lines.length) {
        let eda = Math.min(Math.floor(wallet * RATE.da), Math.floor(afterCode * RATE.cap)), used = Math.ceil(eda / RATE.da);
        if (used > wallet) { used = wallet; eda = Math.floor(used * RATE.da); }
        if (used >= RATE.min) encre = { used, da: eda };
      }
      const total = afterCode - (encre ? encre.da : 0);
      const canDeposit = total >= cat.depositFrom;
      const p = canDeposit ? part : 'full';
      const dueDA = p === 'deposit' ? Math.round(total * cat.deposit) : total;
      return { lines, combos, off, encre, total, p, dueDA, due: fxOf(dueDA, cur), canDeposit };
    }

    // the order as the owner reads it on WhatsApp (and as the copy button gives it)
    // custom work and digital guides need the buyer's "start now" request (the terms' withdrawal clause); every
    // item does since 2026-11-28, when the sticker sheet became what it is, a design service (api/_shop.js)
    const needOk = () => bag.size > 0;
    const blocked = (e) => {
      if (!needOk() || $('c-ok').checked) return false;
      if (e) e.preventDefault();
      $('c-ok-l').classList.add('is-need'); msg(t.okNeed, true); $('c-ok').focus();
      return true;
    };
    const order = (k, dueTxt) => t.waOrder(ref,
      k.lines.map((l) => `• ${name(byId[l.id])}${l.n > 1 ? ` ×${l.n}` : ''}: ${fmtDA(l.da)}`)
        .concat(k.combos.map((c) => `★ ${c.n[lang] || t.combo}: −${fmtDA(c.off)}`))
        .concat(k.off ? [`◆ ${k.off.n[lang] || k.off.n.fr} ${k.off.id} (−${k.off.pct} %): −${fmtDA(k.off.da)}`] : [])
        .concat(k.encre ? [E.wa(nf.format(k.encre.used), fmtDA(k.encre.da))] : []).join('\n'),
      fmtDA(k.total), t.due(dueTxt, k.p), t.routes[route]).concat(needOk() && $('c-ok').checked ? `\n${t.okLine}` : '').concat(k.link ? `\n${E.track(k.link)}` : '').replace(/[\u2066-\u2069]/g, '');   // a chat app shows bidi marks as boxes
    function newRef() {
      const d = new Date(), pad = (n) => String(n).padStart(2, '0'), A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const r = crypto.getRandomValues(new Uint8Array(4));
      return `N-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${[...r].map((x) => A[x % A.length]).join('')}`;
    }

    const chips = (box, list, val, pick) => {
      box.textContent = '';
      list.forEach(([id, label]) => {
        const b = el('button', 'c-chip', label);
        b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(id === val));
        b.addEventListener('click', () => { pick(id); paintBag(); paintGrid(); });
        box.append(b);
      });
      box.setAttribute('role', 'radiogroup');
    };

    /* the payment methods: one tile each, with the marks a buyer looks for and the exact amount that method takes */
    const NS = 'http://www.w3.org/2000/svg';
    const mark = (id, w, h, cls) => {
      const sv = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use');
      sv.setAttribute('width', w); sv.setAttribute('height', h); sv.setAttribute('aria-hidden', 'true'); sv.setAttribute('focusable', 'false');
      u.setAttribute('href', `#${id}`); sv.append(u);
      const b = el('span', `c-mk ${cls || ''}`); b.append(sv); return b;
    };
    const badge = (txt, cls) => el('span', `c-mk c-mk--txt ${cls || ''}`, txt);
    const MARKS = {
      paypal: () => [mark('m-paypal', 18, 18, 'c-mk--pp'), mark('m-visa', 34, 22, 'c-mk--visa'), mark('m-mc', 30, 20)],
      ccp: () => [badge('CCP', 'c-mk--ccp'), badge('BaridiMob', 'c-mk--bm')],
      wire: () => [mark('m-bank', 18, 18, 'c-mk--bank'), badge('IBAN · SWIFT', 'c-mk--plain')],
    };
    function meths(k) {
      const box = $('c-route');
      box.textContent = '';
      box.setAttribute('role', 'radiogroup');
      routes.forEach((r) => {
        const on = r === route, key = r === 'paypal' && !ready ? 'link' : r;
        const b = el('button', 'c-meth');
        b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(on)); b.dataset.route = r;
        const marks = el('span', 'c-meth__marks'); MARKS[r]().forEach((m) => marks.append(m));
        const amt = r === 'ccp' ? fmtDA(k.dueDA) : fmtCur(k.due, cur);
        b.append(marks, el('span', 'c-meth__amt c-num', amt), el('span', 'c-meth__n', t.meth[key][0]), el('span', 'c-meth__d', t.meth[key][1]));
        b.addEventListener('click', () => { route = r; track(`route-${r}`); paintBag(); paintGrid(); const f = $('c-route').querySelector(`[data-route="${r}"]`); if (f) f.focus(); });
        box.append(b);
      });
    }

    let liveT = 0, painted = false, bagSeen = false;
    function paintBag() {
      const k = quote(), count = [...bag.values()].reduce((s, n) => s + n, 0);
      try { sessionStorage.setItem('comptoir-bag', JSON.stringify({ bag: [...bag], cur, ref, code })); } catch { /* storage may be off */ }
      $('c-count').textContent = String(count);
      $('c-empty').hidden = !!bag.size;
      // one reference per bag: made when the first card lands, dropped when the bag empties
      if (bag.size && !ref) ref = newRef();
      if (!bag.size) ref = null;
      $('c-lvl').hidden = $('c-tot').hidden = $('c-route-f').hidden = $('c-act').hidden = !bag.size;

      // receipt lines
      const sum = $('c-sum');
      sum.textContent = '';
      k.lines.forEach((l) => {
        const li = el('li');
        li.append(el('span', '', `${name(byId[l.id])}${l.n > 1 ? ` ×${l.n}` : ''}`), el('span', 'c-v c-num', fmtDA(l.da)));
        sum.append(li);
      });
      k.combos.forEach((c) => {
        const li = el('li', 'is-combo');
        li.append(el('span', '', `★ ${c.n[lang] || t.combo}`), el('span', 'c-v c-num', `−${fmtDA(c.off)}`));
        sum.append(li);
      });

      if (k.off) {
        const li = el('li', 'is-combo is-code');
        li.append(el('span', '', `◆ ${k.off.n[lang] || k.off.n.fr} · ${k.off.id}`), el('span', 'c-v c-num', `−${fmtDA(k.off.da)}`));
        sum.append(li);
      }
      if (k.encre) {
        const li = el('li', 'is-combo is-code');
        li.append(el('span', '', E.line(nf.format(k.encre.used))), el('span', 'c-v c-num', `−${fmtDA(k.encre.da)}`));
        const x = el('button', 'c-encre-x', E.off); x.type = 'button';
        x.addEventListener('click', () => { useEncre = false; track('encre-off'); paintBag(); });
        const li2 = el('li', 'c-encre'); li2.append(x);
        sum.append(li, li2);
      } else if (orderReady && RATE && bag.size) {
        const li = el('li', 'c-encre');
        if (ppCode() && wallet >= RATE.min && !useEncre) {
          const x = el('button', 'c-encre-x', E.on); x.type = 'button';
          x.addEventListener('click', () => { useEncre = true; track('encre-on'); paintBag(); });
          li.append(x);
        } else if (!ppCode()) {
          const a = el('a', '', E.hint(Math.round(RATE.cap * 100)));
          a.href = `../hub/lanterne/${lang === 'fr' ? '' : `?lang=${lang}`}#passeport`;
          li.append(a);
        }
        if (li.childNodes.length) sum.append(li);
      }
      paintCode();

      // a combo one card away
      const near = cat.combos.find((c) => !k.combos.includes(c) && c.needs.filter((id) => bag.has(id)).length === c.needs.length - 1);
      const hint = $('c-hint');
      hint.hidden = !near;
      if (near) hint.textContent = nb(t.hint(name(byId[near.needs.find((id) => !bag.has(id))]), fmtDA(near.off)));
      if (k.combos.length && !hadCombo) { say(t.sayCombo); track('combo'); }
      hadCombo = !!k.combos.length;

      // the level bar, toward the deposit threshold
      const pct = Math.min(100, Math.round((k.total / cat.depositFrom) * 100));
      $('c-lvl-fill').style.width = `${pct}%`;
      $('c-lvl').classList.toggle('is-max', k.canDeposit);
      $('c-lvl-t').textContent = k.canDeposit ? t.lvlMax : t.lvl(fmtDA(cat.depositFrom - k.total));
      if (k.canDeposit && !hadLvl) say(t.sayLvl);
      hadLvl = k.canDeposit;

      // total, rolled
      const big = $('c-big');
      if (!still && k.total !== lastTotal && bag.size) {
        const from = lastTotal, to = k.total, t0 = performance.now();
        const roll = (now) => { const x = Math.min(1, (now - t0) / 280); big.textContent = fmtDA(Math.round(from + (to - from) * (1 - (1 - x) ** 3))); if (x < 1) requestAnimationFrame(roll); };
        requestAnimationFrame(roll);
        big.classList.remove('is-roll'); void big.offsetWidth; big.classList.add('is-roll');
      } else big.textContent = fmtDA(k.total);
      lastTotal = k.total;
      // the spoken total: one polite line once the bag settles, never on the first paint
      clearTimeout(liveT);
      if (painted) liveT = setTimeout(() => { $('c-live').textContent = t.live(count, fmtDA(k.total)); }, 450);
      painted = true;
      const dueTxt = route === 'ccp' ? fmtDA(k.dueDA) : fmtCur(k.due, cur);
      $('c-due').textContent = t.due(dueTxt, k.p);

      meths(k);
      $('c-cur-f').hidden = !bag.size || route === 'ccp';
      chips($('c-cur'), [['EUR', 'EUR €'], ['USD', 'USD $']], cur, (c) => { cur = c; track(`cur-${c}`); });
      $('c-part-f').hidden = !k.canDeposit;
      if (k.canDeposit) chips($('c-part'), [['full', t.full], ['deposit', t.deposit]], k.p, (p) => { part = p; track(`part-${p}`); });

      // the route: the API checkout, a prefilled PayPal.me link, or an order sent on WhatsApp (CCP, transfer)
      const api = route === 'paypal' && ready, link = route === 'paypal' && !ready && s.paylink;
      $('c-ref').textContent = ref || '';
      $('c-pay').hidden = !api;
      $('c-pp').hidden = !link;
      $('c-pay-t').textContent = t.payX(dueTxt);
      if (link) { $('c-pp').href = `${s.paylink}/${k.due}${cur}`; $('c-pp-t').textContent = t.ppGo(dueTxt); }
      const steps = $('c-steps');
      steps.textContent = '';
      (api ? [] : t.steps[link ? 'link' : route](dueTxt)).forEach((x) => steps.append(el('li', '', x)));
      steps.hidden = api;
      $('c-fine').textContent = api ? `${t.fine}${s.env === 'sandbox' ? ` ${t.sandbox}` : ''}` : t.fineR[link ? 'link' : route];
      $('c-wa').href = `${WA}?text=${encodeURIComponent(order(k, dueTxt))}`;
      $('c-wa').classList.toggle('c-btn--alt', api || !!link);

      const gate = needOk() && !$('c-ok').checked;
      $('c-ok-l').hidden = !needOk();
      $('c-lock').hidden = !gate;
      // WhatsApp is the payment itself for CCP and a transfer (so it names the amount); beside PayPal it is only the way to talk
      $('c-wa-t').textContent = api || link ? t.waGo : t.waGoX(dueTxt);
      ['c-pay', 'c-pp', 'c-wa', 'c-copy'].forEach((id) => { if (gate) $(id).setAttribute('aria-disabled', 'true'); else $(id).removeAttribute('aria-disabled'); });
      $('c-dock').hidden = !bag.size || bagSeen;
      $('c-dock-n').textContent = String(count);
      $('c-dock-t').textContent = fmtDA(k.total);
    }

    // PayPal is a route only when it can take the money (the API, or the owner's PayPal.me link);
    // CCP and a bank transfer always are, closed by hand on WhatsApp
    const ready = !!s.ready;
    const routes = [...(ready || s.paylink ? ['paypal'] : []), 'ccp', 'wire'];
    route = routes.includes('paypal') ? 'paypal' : lang === 'en' ? 'wire' : 'ccp';
    if (q.has('cancel')) { msg(t.cancel); track('cancel'); }

    /* the code field: a Lanterne rank shows the code; here it comes off the bag, and the server checks it again */
    const cf = $('c-code-f'), ci = $('c-code'), cb = $('c-code-b'), cm = $('c-code-m');
    function paintCode() {
      cf.hidden = !bag.size || !Object.keys(codes).length;
      ci.readOnly = !!code;
      if (code) ci.value = code;
      cb.textContent = code ? t.remove : t.codeGo;   // short, so the code itself stays readable
      if (code) cb.setAttribute('aria-label', t.codeOff); else cb.removeAttribute('aria-label');
      cf.classList.toggle('is-on', !!code);
      if (code && !cm.classList.contains('is-bad')) cm.textContent = t.codeOk(codes[code].pct);
      if (!code && !cm.classList.contains('is-bad')) cm.textContent = '';
    }
    cf.addEventListener('submit', (e) => {
      e.preventDefault();
      cm.classList.remove('is-bad');
      if (code) { code = null; ci.value = ''; track('code-off'); paintBag(); ci.focus(); return; }
      const c = codeOf(ci.value);
      if (!c) { cm.classList.add('is-bad'); cm.textContent = t.codeBad; track('code-bad'); ci.focus(); return; }
      code = c; say(t.sayCode); track('code'); paintBag();
    });
    ci.addEventListener('input', () => { if (cm.classList.contains('is-bad')) { cm.classList.remove('is-bad'); cm.textContent = ''; } });

    // the phone's bar leads to the bag, so it leaves once the bag itself is on screen
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => { bagSeen = es[es.length - 1].isIntersecting; $('c-dock').hidden = !bag.size || bagSeen; }, { rootMargin: '0px 0px -160px 0px' }).observe($('c-bag'));
    $('c-shop').hidden = false;
    paintTabs(); paintGrid(); paintBag();
    hadCombo = !!quote().combos.length; hadLvl = quote().canDeposit;
    track('view');
    if (byHand) { $('c-how').textContent = nb(t.sayWa); $('c-how').hidden = false; }
    if (add) { say(t.sayAdd); track(`deeplink-${add.id}`); }
    if (fromLink) { track('code-link'); if (!add) say(t.sayCode); }

    $('c-ok').addEventListener('change', () => { $('c-ok-l').classList.remove('is-need'); track(`start-ok-${$('c-ok').checked}`); paintBag(); });
    const btn = $('c-pay');
    btn.addEventListener('click', () => {
      const k = quote();
      if (!k.lines.length || blocked()) return;
      track(`click-${k.p}`);
      checkout(btn, { op: 'create', mode: 'cart', lang, cur, part: k.p, startOk: $('c-ok').checked, bag: k.lines.map((l) => ({ id: l.id, qty: l.n })), ...(k.off ? { code: k.off.id } : {}) }, t.payX(fmtCur(k.due, cur)));
    });
    /* WhatsApp: with the database, the order is saved first (a number, the Encre taken once), then WhatsApp opens with
       the server's figures and the buyer's link. A tab is opened in the click so no popup blocker stops it. */
    const ROUTE_ID = { ccp: 'ccp', wire: 'virement', paypal: 'paypal' };
    $('c-wa').addEventListener('click', (e) => {
      if (blocked(e)) return;
      track(`wa-${route}`);
      try { window.numideaEvent && window.numideaEvent('order', `wa-${route}`); } catch { /* analytics never blocks */ }
      if (!orderReady) return;
      e.preventDefault();
      const a = $('c-wa'), k = quote(), w = window.open('', '_blank');
      const key = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'[x % 54]).join('');
      const go = (txt) => { const url = `${WA}?text=${encodeURIComponent(txt)}`; if (w) { w.opener = null; w.location.href = url; } else location.href = url; };
      const body = () => ({ op: 'place', ref, k: key, route: ROUTE_ID[route] || 'whatsapp', lang, cur, part: k.p, code: k.off ? k.off.id : null,
        bag: k.lines.map((l) => ({ id: l.id, qty: l.n })), ...(k.encre && ppCode() ? { passeport: ppCode(), useEncre: true } : { useEncre: false }) });
      const place = (tries) => fetch('/api/order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body()) })
        .then((r) => r.json().then((j) => (r.ok ? j : Promise.reject(j.error))))
        .catch((err) => { if (err === 'ref' && tries) { ref = newRef(); return place(tries - 1); } return Promise.reject(err); });
      a.setAttribute('aria-busy', 'true');
      place(1).then((j) => {
        if (k.encre && !j.encre) msg(E.gone, true); else msg(E.saved);
        if (j.wallet != null) wallet = j.wallet;
        const link = `${location.origin}${location.pathname}?order=${j.ref}&k=${j.k}${lang === 'fr' ? '' : `&lang=${lang}`}`;
        const sk = { ...k, encre: j.encre ? { used: j.encre.used, da: -j.encre.da } : null, total: j.totalDA, dueDA: j.dueDA, due: Math.round(+j.amount), link };
        go(order(sk, route === 'ccp' ? fmtDA(sk.dueDA) : fmtCur(sk.due, cur)));
        track('order-saved');
        ref = null; try { sessionStorage.removeItem('comptoir-bag'); } catch { /* storage may be off */ }
      }).catch(() => {
        // the server did not take it: the order still goes, by hand, without Encre (nothing was taken)
        useEncre = false; paintBag();
        const plain = quote();
        go(order(plain, route === 'ccp' ? fmtDA(plain.dueDA) : fmtCur(plain.due, cur)));
        track('order-unsaved');
      }).finally(() => { a.removeAttribute('aria-busy'); });
    });
    $('c-pp').addEventListener('click', (e) => { if (!blocked(e)) track('paylink'); });
    $('c-copy').addEventListener('click', () => {
      if (blocked()) return;
      const k = quote(), b = $('c-copy');
      const txt = order(k, route === 'ccp' ? fmtDA(k.dueDA) : fmtCur(k.due, cur));
      Promise.resolve().then(() => navigator.clipboard.writeText(txt)).then(() => {
        b.textContent = t.copied; track('copy');
        setTimeout(() => { b.textContent = t.copy; }, 2000);
      }).catch(() => { /* no clipboard: the WhatsApp button carries the same text */ });
    });
  }

  function checkout(btn, body, label) {
    if (btn.getAttribute('aria-busy') === 'true') return;
    btn.setAttribute('aria-busy', 'true');
    const lab = btn.querySelector('.c-btn__t');
    lab.textContent = t.busy;
    post(body).then((r) => (r.ok ? r.json() : r.json().then((j) => Promise.reject(j.error))))
      .then((j) => { location.assign(j.approve); })
      .catch((e) => {
        btn.removeAttribute('aria-busy');
        lab.textContent = label;
        msg(e === 'link' ? t.expired : t.fail, true);
      });
  }
})();
