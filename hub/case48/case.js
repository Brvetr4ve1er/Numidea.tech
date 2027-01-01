/* Season 01 • standalone simulation. Keep the public snapshot separate from the private notebook. */
(() => {
  "use strict";
  const main = document.querySelector("main"),
    key = "numidea.lanterne.48.v4";
  const langs = ["en", "fr", "ar"];
  let lang = new URLSearchParams(location.search).get("lang") || "en";
  if (!langs.includes(lang)) lang = "en";
  const t = (str) => str.split("|")[langs.indexOf(lang)];
  const esc = (v) =>
    String(v)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  const num = (v) =>
    String(v)
      .replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c))
      .replace(/[\s,٬]/g, "");
  const titles = [
    "Intake|Accueil|الاستقبال",
    "Evidence|Pièces|الأدلة",
    "Timeline|Chronologie|التسلسل",
    "Accounts|Comptes|الحسابات",
    "Verdict|Verdict|القرار",
    "Field test|Épreuve|الاختبار",
    "Passport|Passeport|الجواز",
  ];
  const badges = [
    [
      "◈",
      "Source analysis|Analyse des sources|تحليل المصادر",
      "Separate a claim from a record|Distinguer déclaration et registre|تمييز الادعاء عن السجل",
    ],
    [
      "◷",
      "Reconstruction|Reconstitution|إعادة البناء",
      "Order five events|Ordonner cinq événements|ترتيب خمسة أحداث",
    ],
    [
      "∑",
      "Reconciliation|Rapprochement|مطابقة الحسابات",
      "Balance both orders and costs|Rapprocher commandes et coûts|مطابقة الطلبين والتكاليف",
    ],
    [
      "⚖",
      "Judgment|Discernement|حسن التقدير",
      "Support a decision with records|Justifier une décision avec des pièces|تبرير القرار بأدلة",
    ],
    [
      "✦",
      "Transfer|Mise en pratique|تطبيق مستقل",
      "Solve a fresh case unaided|Résoudre un nouveau cas sans aide|حل قضية جديدة دون مساعدة",
    ],
  ];
  const paths = [
    "Scout|Éclaireur|كشّاف",
    "Analyst|Analyste|محلّل",
    "Guardian|Gardien|حارس",
  ];
  const docs = [
    [
      "Invoice 417|Facture 417|فاتورة 417",
      "08:12 · BBA / 417\nN. Amari · 12 × 4 000 DA\nTransfer before dispatch. No discount. Deposit carried over from yesterday.|08:12 · BBA / 417\nN. Amari · 12 × 4 000 DA\nVirement avant départ. Aucune remise. Acompte de la veille à déduire.|08:12 · BBA / 417\nن. عماري · 12 × 4 000 دج\nتحويل قبل الإرسال. لا خصم. تُحتسب دفعة الأمس.",
    ],
    [
      "Client chat|Chat client|محادثة العميل",
      "09:16 · N. Amari\n“Sent the rest. Please hurry.”\nImage · 36 000 DA / R82 / scheduled for 14:00. Status cropped.|09:16 · N. Amari\n« Le reste est envoyé. Faites vite. »\nImage · 36 000 DA / R82 / programmé à 14 h. Statut coupé.|09:16 · ن. عماري\n«بعثت الباقي، زربوا شوية.»\nصورة · 36 000 دج / R82 / مجدول على 14:00. الحالة مقصوصة.",
    ],
    [
      "Merchant ledger|Relevé marchand|كشف المتجر",
      "Posted credits through 11:00 · all accounts\nYesterday 17:45 · +12 000 · 417 / A11\nToday 09:22 · +36 000 · 471 / R28\nToday 10:05 · +8 000 · 412 / C14\nNo other entries.|Crédits comptabilisés à 11 h · tous comptes\nHier 17:45 · +12 000 · 417 / A11\nCe jour 09:22 · +36 000 · 471 / R28\nCe jour 10:05 · +8 000 · 412 / C14\nAucune autre écriture.|الدفعات المقيّدة حتى 11:00 · كل الحسابات\nأمس 17:45 · +12 000 · 417 / A11\nاليوم 09:22 · +36 000 · 471 / R28\nاليوم 10:05 · +8 000 · 412 / C14\nلا قيود أخرى.",
    ],
    [
      "Dispatch log|Journal des départs|سجل الإرسال",
      "09:31 · 417 → PAID / Samir / manual\n09:38 · label printed\n10:02 · parcel scanned aboard van 6\n11:00 · no delivery scan.|09:31 · 417 → PAYÉ / Samir / manuel\n09:38 · étiquette imprimée\n10:02 · colis scanné dans le fourgon 6\n11:00 · aucune livraison enregistrée.|09:31 · 417 ← مدفوع / سمير / يدوي\n09:38 · طباعة الملصق\n10:02 · تحميل الطرد في الشاحنة 6\n11:00 · لا تسجيل للتسليم.",
    ],
    [
      "Samir · voice note|Samir · vocal|تسجيل سمير",
      "10:21 · “I saw 36,000 come in before the van left. I think it was R82. I checked the amount, not the order.”|10:21 · « J’ai vu arriver 36 000 avant le départ. R82, je crois. J’ai vérifié le montant, pas la commande. »|10:21 · «شفت 36 ألف دخلت قبل ما تروح الشاحنة. نظن R82. شفت المبلغ وما شفتش رقم الطلب.»",
    ],
    [
      "Invoice 471|Facture 471|فاتورة 471",
      "08:40 · S. Belaid / 471\n9 × 4 000 DA · paid in full by R28. Collection tomorrow.|08:40 · S. Belaid / 471\n9 × 4 000 DA · réglé intégralement par R28. Retrait demain.|08:40 · س. بلعيد / 471\n9 × 4 000 دج · سُدّدت بالكامل عبر R28. الاستلام غدًا.",
    ],
    [
      "Courier · radio|Transporteur · radio|اتصال الناقل",
      "10:56 · Van 6\nDelivery at 11:15. Request a hold by 11:10 to keep the parcel at the depot until 14:15. Outbound fee 900 DA already charged. Return adds 600 DA. Holding is free.|10:56 · Fourgon 6\nLivraison à 11:15. Blocage à demander avant 11:10 pour une garde au dépôt jusqu’à 14:15. Aller déjà facturé 900 DA. Retour en supplément 600 DA. Blocage gratuit.|10:56 · الشاحنة 6\nالتسليم 11:15. اطلب التعليق قبل 11:10 للحفظ مجانًا في المستودع حتى 14:15. خُصم 900 دج للنقل. الإرجاع يضيف 600 دج.",
    ],
    [
      "Warehouse|Entrepôt|المخزن",
      "417 · Stock cost 2 100 DA per unit. Returned units can be resold at full price. No restocking fee.|417 · Coût unitaire 2 100 DA. Les articles retournés sont revendables au prix initial. Aucun frais de remise en stock.|417 · تكلفة القطعة 2 100 دج. يمكن إعادة بيع المرتجع بسعره الكامل دون رسوم تخزين.",
    ],
    [
      "Staff chat|Groupe interne|مجموعة الموظفين",
      "09:52 · “The printer keeps duplicating labels.”\n10:02 · “Only on van 2. Fixed.”|09:52 · « L’imprimante sort les étiquettes en double. »\n10:02 · « Seulement pour le fourgon 2. Réglé. »|09:52 · «الطابعة تكرر الملصقات.»\n10:02 · «فقط للشاحنة 2. تصلحت.»",
    ],
    [
      "Workshop rules|Règles de l’atelier|قواعد الورشة",
      "Match order ID and transfer reference before release. A deposit counts once. In this simulation a scheduled payment may still fail. Never infer intent from a mismatch.|Avant remise, rapprocher commande et référence du virement. Compter chaque acompte une fois. Dans ce jeu un virement programmé peut échouer. Une incohérence ne prouve pas une intention.|طابق رقم الطلب ومرجع التحويل قبل التسليم. احسب العربون مرة واحدة. في المحاكاة قد يفشل الدفع المجدول. الاختلاف لا يثبت النية.",
    ],
  ];
  let line = 0;
  const fresh = () => ({
    talk: [],
    reply: null,
    name: "",
    pet: "",
    path: 0,
    step: 0,
    seen: [],
    pins: [],
    slots: [0, 3, 5, 7, 4, 1, 8, 2, 6, 9],
    lead: 0,
    order: [],
    doc: 0,
    notes: "",
    answers: {},
    exam: null,
    decision: null,
  });
  let reward = 0;
  let s = fresh(),
    warning = false,
    feedback = "",
    panel = 0,
    shared = null;
  try {
    const data =
      typeof renderCourseBoard === "function"
        ? null
        : JSON.parse(localStorage.getItem(key));
    if (
      data?.answers &&
      Number.isInteger(data.step) &&
      data.step >= 0 &&
      data.step <= 5
    )
      s = data;
  } catch {
    warning = true;
  }
  panel = s.name && s.pet ? Math.min(6, s.step + 1) : 0;
  function save() {
    if (practice) return;
    try {
      localStorage.setItem(key, JSON.stringify(s));
    } catch {
      warning = true;
    }
  }
  function snapshot() {
    return [4, s.name, s.pet, s.path, s.step];
  }
  function decode() {
    shared = null;
    if (!location.hash.startsWith("#p=")) return;
    try {
      const [v, name, pet, path, step] = JSON.parse(
        decodeURIComponent(location.hash.slice(3)),
      );
      if (
        (v === 1 || v === 2 || v === 3 || v === 4) &&
        typeof name === "string" &&
        name.length <= 40 &&
        typeof pet === "string" &&
        pet.length <= 20 &&
        [0, 1, 2].includes(path) &&
        [1, 2, 3, 4, 5].includes(step)
      )
        shared = { name, pet, path, step, v };
    } catch {}
  }
  decode();
  function pet(p) {
    const n = p.step,
      c = ["#80f3cc", "#9eaaff", "#ffac64"][p.path];
    return `<div class="pet"><svg viewBox="0 0 52 48" aria-hidden="true" shape-rendering="crispEdges">
  <ellipse cx="25" cy="44" rx="21" ry="2" fill="#080e19"/>
  <path class="tail" d="M33 38h8V27h4v-6h-5v-4h9v13h-4v11H33" fill="#090e1c" stroke="${c}"/>
  <path fill="#090e1c" stroke="${c}" d="M9 8h4l7 6h9l7-6h3v18l-5 5 3 11h-9v-3h-6v3h-9l2-11-6-5Z"/>
  <path fill="#f38a87" d="M12 12v5h5M36 12v5h-5"/>
  <path class="eye" fill="#ffcd57" d="M14 20h7v4h-5zM34 20h-7v4h5z"/>
  <path fill="#ff6861" d="M16 30h17v3H16zM22 26h4l-2 2z"/>
  ${n >= 1 ? '<path fill="#ffc360" d="M22 32h4v4h-4z"/>' : ""}
  ${n >= 2 ? ['<path fill="none" stroke="#81f3cd" d="M12 19h10v7H12zM22 21h5"/>', '<path fill="#9eaaff" d="M8 17h32v3H8zM36 19h5v7h-5z"/>', '<path fill="#ffac64" d="M15 31 6 42h7l4-11M32 31l10 11h-6z"/>'][p.path] : ""}
  ${n >= 4 ? '<path fill="' + c + '" d="M18 11V4l4 3 3-6 3 6 4-3v7Z"/>' : ""}
  ${n === 5 ? '<path fill="#ffdc80" d="m5 3 1 4 4 1-4 1-1 4-1-4-4-1 4-1zm40 0 1 4 4 1-4 1-1 4-1-4-4-1 4-1z"/>' : ""}
  </svg><div><small>${t(paths[p.path])} · ${n + 1}</small><h3><bdi>${esc(p.pet || "…")}</bdi></h3>${n * 100} XP · ${n}/5<i><b style="width:${n * 20}%"></b></i></div></div>`;
  }
  const btn = (action, label, cls = "", extra = "") =>
    `<button type="button" data-act="${action}" class="${cls}" ${extra}>${label}</button>`;
  const choice = (action, label, on) =>
    btn(action, label, "", 'aria-pressed="' + on + '"');
  const field = (id, label, v = "", max = 40) =>
    `<label>${t(label)}<input data-id="${id}" maxlength="${max}" dir="auto" value="${esc(v)}"></label>`;
  const area = (id, label, v) =>
    `<label>${t(label)}<textarea dir="auto" data-id="${id}" maxlength="2400">${esc(v || "")}</textarea></label>`;
  const pick = (id, label, options) =>
    `<label>${t(label)}<select data-id="${id}"><option value="">—</option>${options.map((x, i) => `<option value="${i}" ${s.answers[id] === String(i) ? "selected" : ""}>${t(x)}</option>`).join("")}</select></label>`;
  const amount = (id, label) =>
    field(id, label, s.answers[id], 12).replace(
      "<input",
      '<input inputmode="numeric"',
    );
  const note = (str) => `<p class="notice">${t(str)}</p>`;
  const hint = (str) =>
    `<details><summary>${t("Kūro · field notes|Kūro · méthode|كورو · ملاحظات")}</summary><p>${t(str)}</p></details>`;
  const done = () => btn("next", t("Continue →|Continuer →|متابعة ←"), "go");
  const submit = () =>
    panel <= s.step
      ? done()
      : btn("check", t("Submit findings|Valider|تأكيد النتائج"), "go");
  const code = (i) => String.fromCharCode(65 + i);
  function intake() {
    return `${!s.step ? '<div class="lobby">' + witnesses.map(([name], i) => '<div class="face f' + i + '"><b>' + t(name) + "</b></div>").join("") + "</div>" : ""}<h2>${t("The van has already left.|Le fourgon est déjà parti.|غادرت الشاحنة بالفعل.")}</h2>
  <p>${t("Bordj Bou Arréridj, 11:00. A customer says order 417 is paid. Samir agrees. The owner cannot find 48,000 DA in the ledger. You have one radio call before delivery. Time advances only when you choose.|Bordj Bou Arréridj, 11 h. Le client dit avoir payé la commande 417. Samir confirme. Le patron ne retrouve pas les 48 000 DA. Un seul appel avant la livraison. Le temps avance à chaque décision.|برج بوعريريج، الساعة 11:00. يؤكد الزبون وسمير دفع الطلب 417. لم يجد صاحب المتجر مبلغ 48 ألف دج في السجل. لديك اتصال واحد قبل التسليم. الوقت يتقدم بالقرار فقط.")}</p>
  <p class="dim">${t("Simulation · Inspect the files, reconstruct events and defend your decision. Each skill adds 100 XP once. Your companion changes as you progress.|Simulation · Inspectez les pièces, reconstituez les faits et défendez votre décision. Chaque compétence rapporte 100 XP une seule fois. Votre compagnon évolue.|محاكاة · افحص الأدلة ورتّب الوقائع وبرّر قرارك. كل مهارة تمنحك 100 نقطة مرة واحدة ويتطور رفيقك.")}</p>
  ${!s.step ? btn("quick", t("Enter the desk now|Accéder à l’enquête|ابدأ التحقيق الآن"), "go") + '<p class="dim">' + t("Blank names use Guest and Nox. Edit them here later.|Sans noms, vous jouez avec Invité et Nox. Modifiez-les ici plus tard.|سنستخدم ضيف وNox عند ترك الاسمين فارغين. يمكن تعديلهما لاحقًا.") + "</p>" : ""}
  ${field("name", "Passport alias|Pseudo du passeport|اسم الجواز المستعار", s.name)}
  ${field("pet", "Name your companion|Nom du compagnon|اسم رفيقك", s.pet, 20)}
  <div class="row">${paths.map((x, i) => choice("path" + i, t(x), s.path === i)).join("")}</div>
  <p class="dim">${t("Choose your gear at level 3. All paths earn the same skills.|Votre choix détermine l’équipement au niveau 3. Mêmes compétences pour tous.|اختيارك يحدد العتاد في المستوى الثالث. المهارات واحدة للجميع.")}</p>
  ${btn("begin", t("Open file 417|Ouvrir le dossier 417|فتح الملف 417"), "go")}`;
  }
  // Exhibit identities stay stable even when a player rearranges the desk.
  const leads = [
    "Who owns R28?|À qui appartient R28 ?|لمن يعود R28؟",
    "Who changed the status?|Qui a changé le statut ?|من غيّر الحالة؟",
    "The duplicate label|Le double tirage|الملصق المكرر",
    "The actual balance|Le vrai solde|الرصيد الحقيقي",
  ];
  const follow = [
    [
      "Did you compare the order IDs?|Tu as comparé les commandes ?|قارنت أرقام الطلبات؟",
      "The six and the zeros matched. I didn’t open the row until you showed me the statement.|Le six et les zéros correspondaient. Je n’ai ouvert la ligne qu’en voyant ton relevé.|شفت الستة والصفار كيف كيف. ما فتحتش السطر حتى ورّيتني الكشف.",
    ],
    [
      "When did you expect the money to arrive?|Quand devais-tu recevoir la confirmation ?|وقتاش كنت تستنى التأكيد؟",
      "I expected confirmation after lunch. I sent the picture before the scheduled time.|J’attendais la confirmation après le déjeuner. J’ai envoyé la photo avant l’heure prévue.|كنت نستنى التأكيد بعد الغدا. بعثت الصورة قبل الوقت المبرمج.",
    ],
    [
      "Does the same offset apply to the label?|Même décalage sur l’étiquette ?|حتى الملصق عندو نفس الفرق؟",
      "No. The loading scan is the only entry I’d correct. The van number on it is reliable.|Non. Je corrigerais seulement l’heure du chargement. Le numéro du fourgon est bon.|لا. صحّح غير ساعة التحميل. رقم الشاحنة صحيح.",
    ],
  ];
  const marks = [
    "417",
    "R82",
    "R28",
    "10:02",
    "10:21",
    "471",
    "10:56",
    "× 12",
    "09:52",
    "§ 01",
  ];
  const moveTip =
    "Drag a card onto another to answer the selected question, or select a card and press Connect. Show a card to a witness, then ask a follow-up to record their statement.|Glissez une pièce sur une autre pour répondre à la question, ou sélectionnez une pièce puis Relier. Présentez une pièce à un témoin puis relancez-le pour consigner sa réponse.|اسحب وثيقة فوق أخرى للإجابة عن السؤال، أو اختر وثيقة واضغط ربط. اعرضها على شاهد واطرح سؤال المتابعة لتسجيل الشهادة.";
  let pending = null,
    moveMode = false,
    drag = null,
    cut = null;
  function collect(i) {
    s.doc = i;
    s.reply = null;
    if (!s.seen.includes(i)) s.seen.push(i);
  }
  function desk() {
    const i = s.doc,
      q = s.lead,
      review = s.step > 0;
    const count = links.filter((_, j) => s.answers["pair" + j]).length;
    return `<div class="casebar"><strong>№ 417 / ${t("Evidence desk|Table d’enquête|مكتب التحقيق")}</strong><span>${t("Read|Lus|قراءة")} ${s.seen.length}/10 · ${t("Statements|Témoignages|شهادات")} ${s.talk.length}/3 · ${t("Links|Liens|روابط")} ${count}/4</span></div>
 <div class="deskgrid"><div>
 <div class="leadnav">${leads.map((label, j) => choice("lead" + j, `<b>0${j + 1} ${esc(s.answers["pair" + j] || "··")}</b> ${t(label)}`, j === q)).join("")}</div>
 <div class="leadtext">${t(links[q][0])}</div>
 <div class="felt" dir="ltr"><svg class="yarn" aria-hidden="true"></svg>
 ${s.slots
   .map(
     (
       j,
     ) => `<button type="button" data-act="doc${j}" data-card="${j}" class="slip s${j}" aria-pressed="${i === j}" ${pending === j ? 'data-from="1"' : ""}>
 <span class="tack"></span><b>${code(j)} <i>${s.pins.includes(j) ? "◆" : ""}${s.seen.includes(j) ? "✓" : ""}</i></b><span class="mark">${marks[j]}</span><span dir="auto">${t(docs[j][0])}</span></button>`,
   )
   .join("")}</div>
 ${
   review
     ? ""
     : `<div class="tools row">${btn("connect", pending === null ? t("Connect|Relier|ربط") + " · " + code(i) : code(pending) + " → " + t("Pick another|Autre pièce|اختر الثانية"), "go")}${choice("arrange", t("Move|Déplacer|نقل"), moveMode)}${btn("unlink", t("Cut thread|Couper le fil|قطع الخيط"), " ", s.answers["pair" + q] ? "" : "disabled")}</div>
 <p role="status" class="tip">${t(moveMode ? "Drop one card on another to swap their places.|Glissez une fiche sur une autre pour échanger leurs places.|اسحب بطاقة فوق أخرى لتبديل مكانيهما." : moveTip)}</p>`
 }
 <div class="suspects">${witnesses.map(([who], j) => btn("ask" + j, `<span class="face f${j}"></span><b>${t(who)} ${s.talk.includes(j) ? "✓" : ""}</b>`, "person", 'data-person="' + j + '"')).join("")}</div>
 </div><div class="reader">
 <article class="paper"><small>${code(i)} / ${t(docs[i][0])}</small><p dir="auto">${t(docs[i][1])}</p>
 ${review ? "" : btn("pin", t(s.pins.includes(i) ? "Unpin|Détacher|إلغاء التثبيت" : "◆ Pin|◆ Épingler|◆ تثبيت"))}</article>
 <div class="tray" data-tray="1"><strong>${t("Case file|Dossier|ملف القضية")} · ${s.pins.length}/3</strong><p>${t("Pin three originals proving the price, payments and owner of the matching credit.|Épinglez trois originaux établissant le prix, les paiements et l’affectation du crédit.|ثبّت ثلاث وثائق أصلية تثبت السعر والدفعات ولمن يعود المبلغ.")}</p>
 <div class="row">${s.pins.map((j) => btn("file" + j, code(j) + " · " + marks[j])).join("")}</div></div>
 ${s.talk.map((j) => "<details><summary>" + t(witnesses[j][0]) + "</summary>" + t(witnesses[j][2]) + "<p>" + t(follow[j][1]) + "</p></details>").join("")}
 <div class="row">${submit()}</div>
 </div></div>`;
  }
  function wire() {
    const board = main.querySelector(".felt");
    if (!board) return;
    const rect = board.getBoundingClientRect();
    const point = (c) => {
      const el = board.querySelector(
        '[data-card="' + (c.charCodeAt(0) - 65) + '"] .tack',
      );
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return [
        r.left + r.width / 2 - rect.left,
        r.top + r.height / 2 - rect.top,
      ];
    };
    const yarn = board.querySelector(".yarn");
    yarn.innerHTML = links
      .map((_, j) => {
        const pair = s.answers["pair" + j];
        if (!/^[A-J]{2}$/.test(pair || "")) return "";
        const [x, y] = point(pair[0]),
          [u, v] = point(pair[1]);
        const bend = (j % 2 ? -1 : 1) * (24 + 9 * j);
        return `<path d="M${x},${y} Q${(x + u) / 2},${(y + v) / 2 + bend} ${u},${v}" class="${j === s.lead ? "current" : ""}"/>`;
      })
      .join("");
  }
  function joinPair(a, b) {
    if (a === b || s.step > 0) return;
    if (moveMode) {
      const i = s.slots.indexOf(a),
        j = s.slots.indexOf(b);
      [s.slots[i], s.slots[j]] = [b, a];
    } else {
      s.answers["pair" + s.lead] = [code(a), code(b)].sort().join("");
      collect(b);
    }
    pending = null;
  }
  function deskClick(a, i) {
    if (a.startsWith("lead")) {
      s.lead = i;
      pending = null;
      moveMode = false;
    }
    if (a === "unlink") {
      delete s.answers["pair" + s.lead];
      pending = null;
    }
    if (a === "connect") {
      pending = pending === null ? s.doc : null;
      moveMode = false;
    }
    if (a === "arrange") {
      moveMode = !moveMode;
      pending = moveMode ? s.doc : null;
    }
    if (a.startsWith("doc") || a.startsWith("file")) {
      if (pending !== null && pending !== i) {
        joinPair(pending, i);
        moveMode = false;
      } else {
        collect(i);
        pending = null;
        moveMode = false;
      }
    }
  }
  function installDesk() {
    // A kinetic drag can suppress the next synthetic mouse click. For a stationary
    // single-finger tap on a desk control use the same action as the keyboard.
    let tap = null;
    document.addEventListener(
      "touchstart",
      (e) => {
        const b = e.target.closest(
          ".desk button:not([data-card]),.theatre button",
        );
        tap =
          b && e.touches.length === 1
            ? { b, x: e.touches[0].clientX, y: e.touches[0].clientY }
            : null;
      },
      { passive: true },
    );
    document.addEventListener("touchcancel", () => (tap = null));
    document.addEventListener(
      "touchend",
      (e) => {
        const start = tap;
        tap = null;
        if (!start || e.touches.length || !e.cancelable || !start.b.isConnected)
          return;
        const { clientX: x, clientY: y } = e.changedTouches[0];
        if (
          Math.hypot(x - start.x, y - start.y) > 7 ||
          !start.b.contains(document.elementFromPoint(x, y))
        )
          return;
        e.preventDefault();
        start.b.click();
      },
      { passive: false },
    );
    window.addEventListener("resize", wire);
    if (window.ResizeObserver) new ResizeObserver(wire).observe(main);
    const clearDrag = () => {
      if (!drag) return;
      drag.ghost?.remove();
      main
        .querySelectorAll(".over,.lifted")
        .forEach((e) => e.classList.remove("over", "lifted"));
      drag = null;
    };
    function target(e) {
      return document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest("[data-card],[data-person],[data-tray]");
    }
    main.addEventListener("pointerdown", (e) => {
      const el = e.target.closest("[data-card]");
      if (!el || s.step > 0 || drag || e.button !== 0) return;
      drag = {
        el,
        id: e.pointerId,
        i: +el.dataset.card,
        x: e.clientX,
        y: e.clientY,
      };
      el.setPointerCapture(e.pointerId);
    });
    main.addEventListener("pointermove", (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (!drag.ghost) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
        drag.ghost = drag.el.cloneNode(true);
        drag.ghost.classList.add("floating");
        drag.ghost.removeAttribute("data-act");
        drag.ghost.setAttribute("aria-hidden", "true");
        drag.el.classList.add("lifted");
        document.body.append(drag.ghost);
      }
      drag.ghost.style.left = e.clientX + "px";
      drag.ghost.style.top = e.clientY + "px";
      main.querySelector(".over")?.classList.remove("over");
      target(e)?.classList.add("over");
    });
    main.addEventListener("pointerup", (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (!drag.ghost) {
        clearDrag();
        return;
      }
      const zone = target(e),
        from = drag.i;
      clearDrag();
      e.preventDefault();
      // Redraw detaches the captured element so the synthetic click cannot open a second exhibit.
      collect(from);
      pending = null;
      if (zone?.hasAttribute("data-card")) joinPair(from, +zone.dataset.card);
      moveMode = false;
      const act = zone?.hasAttribute("data-person")
        ? "ask" + zone.dataset.person
        : zone?.hasAttribute("data-tray") && !s.pins.includes(from)
          ? "pin"
          : "";
      save();
      draw();
      if (act) main.querySelector('[data-act="' + act + '"]')?.click();
    });
    for (const k of ["pointercancel", "lostpointercapture"])
      main.addEventListener(k, clearDrag);
  }
  function popup(markup) {
    const dlg = document.createElement("dialog");
    dlg.className = "theatre";
    dlg.innerHTML = markup;
    document.body.append(dlg);
    dlg.addEventListener("close", () => dlg.remove(), { once: true });
    dlg.showModal();
    return dlg;
  }
  function interrogate(j, ok) {
    const w = witnesses[j];
    const dlg =
      popup(`<div class="interview"><div role="img" aria-label="${t(w[0])}" class="face f${j} acting ${ok ? "admit" : "doubt"}"></div>
 <div class="speech"><small>${t("Exhibit|Pièce|وثيقة")} ${code(s.doc)} · ${t(docs[s.doc][0])}</small><h2>${t(w[0])}</h2><b>${t(w[1])}</b><p aria-live="polite">${t(w[ok ? 2 : 3])}</p>
 ${ok ? btn("press", t(follow[j][0]), "go") : ""}
 ${btn("exit", t("Back to desk|Retour au bureau|العودة للمكتب"))}</div></div>`);
    dlg.setAttribute("aria-label", t(w[0]));
    dlg.addEventListener(
      "close",
      () =>
        main
          .querySelector('[data-act="ask' + j + '"]')
          ?.focus({ preventScroll: true }),
      { once: true },
    );
    dlg.onclick = (e) => {
      const a = e.target.closest("button")?.dataset.act;
      if (a === "exit") dlg.close();
      if (a === "press") {
        if (!s.talk.includes(j)) {
          s.talk.push(j);
          save();
          draw();
        }

        dlg.querySelector("b").textContent = t(follow[j][0]);
        dlg.querySelector("p").textContent = t(follow[j][1]);
        dlg.querySelector("[data-act=press]").remove();
        const face = dlg.querySelector(".face");
        face.replaceWith(face.cloneNode());
        dlg.querySelector("button").focus();
      }
    };
  }
  const cutTitles = [
    "Gone too soon|Parti trop tôt|تسليم مبكر",
    "The hold|En attente|تعليق التسليم",
    "Return to sender|Retour à l’atelier|العودة للورشة",
    "Released|Remis au client|تم التسليم",
    "Two orders|Deux commandes|طلبان",
    "Reversal|Contre-passation|عكس القيد",
  ];
  function playCut(n) {
    const caption = n < 3 ? radio[n] : endings[n - 3];
    const dlg =
      popup(`<div class="reel"><div class="film"><div class="establish plate bg1"></div><div class="still shot${n}"></div><b dir="ltr">BBA &nbsp; / &nbsp; ${["11:15", "11:08", "11:08", "14:10", "14:10", "14:10"][n]} &nbsp; • &nbsp; 417</b></div>
 <div class="credits"><h2>${t(cutTitles[n])}</h2><p>${t(caption)}</p><div class="row">${btn("resume", t(n === 0 || n === 2 ? "Rewind|Revenir en arrière|إعادة القرار" : "Continue|Continuer|متابعة"), "go")}${btn("again", t("Replay|Revoir|إعادة المشهد"))}</div></div></div>`);
    dlg.setAttribute("aria-label", t(cutTitles[n]));
    dlg.onclick = (e) => {
      const a = e.target.closest("button")?.dataset.act;
      if (a === "resume") dlg.close();
      if (a === "again") {
        const reel = dlg.querySelector(".reel");
        reel.replaceWith(reel.cloneNode(true));
        dlg.querySelector("[data-act=again]").focus({ preventScroll: true });
      }
    };
  }

  function evidence() {
    return desk();
  }
  const events = [
    "Parcel loaded|Chargement|تحميل الطرد",
    "Deposit posted|Acompte crédité|تقييد العربون",
    "Order marked paid|Statut payé|تغيير الحالة إلى مدفوع",
    "Customer message|Message client|رسالة الزبون",
    "36 000 DA posted|Crédit de 36 000 DA|تقييد 36 ألف دج",
  ];
  function timeline() {
    return `<h2>${t("What happened first?|Dans quel ordre ?|ماذا حدث أولًا؟")}</h2><p>${t("Select events from earliest to latest. Tap a placed event to remove it.|Sélectionnez les faits du plus ancien au plus récent. Touchez un fait placé pour le retirer.|رتّب من الأقدم إلى الأحدث. اضغط على الحدث المرتب لإزالته.")}</p>
  <div class="row">${events.map((x, i) => (s.order.includes(i) ? "" : btn("event" + i, t(x)))).join("")}</div>
  <article class="paper"><ol>${s.order.map((i) => "<li>" + btn("event" + i, t(events[i])) + "</li>").join("") || "—"}</ol></article>
  ${note(witnesses[2][2])}${field("time", clock, s.answers.time, 5)}
  ${pick("ref", "Which reference was actually credited today for 36 000?|Quelle référence correspond aux 36 000 crédités ce jour ?|ما مرجع دفعة اليوم البالغة 36 ألفًا؟", ["R82", "A11", "R28", "C14"])}
  ${submit()}${hint("Compare dates before hours. A label being printed does not mean the parcel left.|Comparez les dates avant les heures. Imprimer une étiquette ne signifie pas expédier.|قارن التواريخ قبل الساعات. طباعة الملصق لا تعني خروج الطرد.")}`;
  }
  function accounts() {
    return `<h2>${t("How much is actually missing?|Combien manque-t-il vraiment ?|ما المبلغ الناقص فعلًا؟")}</h2>
  <p>${t("Use whole DA at 11:00. Model two separate outcomes. In the first the goods are returned. In the second they are delivered and no further payment arrives. Keep the deposit in the second scenario.|En DA entiers à 11 h. Comparez deux scénarios. Colis retourné, puis colis livré sans autre règlement. Dans le deuxième cas, l’acompte reste acquis.|بالدينار عند 11:00. قارن حالتين منفصلتين. الأولى إرجاع الطرد. الثانية تسليمه دون دفعة أخرى مع الاحتفاظ بالعربون.")}</p>
  ${amount("due", "417 · outstanding balance|417 · solde dû|417 · المتبقي")}
  ${amount("other", "471 · outstanding balance|471 · solde dû|471 · المتبقي")}
  ${amount("return", "Total transport if returned|Transport total en cas de retour|إجمالي النقل عند الإرجاع")}
  ${amount("cap", charges)}
  ${amount("loss", "If delivered · net cost out of pocket, excluding lost margin|Si livré · perte nette au coût, hors marge espérée|عند التسليم · صافي الخسارة بالتكلفة دون الربح المتوقع")}
  ${submit()}${hint("Receivable = price − posted payments for that order. Net cost exposure = units × cost + incurred shipping − retained payments. A return saves stock but costs another trip.|Créance = prix − paiements affectés. Perte au coût = quantité × coût + transport engagé − paiements conservés. Un retour récupère le stock mais ajoute un trajet.|الدين = السعر ناقص دفعات الطلب. صافي الخسارة = الكمية × التكلفة + النقل المدفوع − المقبوض المحتفظ به. الإرجاع يعيد المخزون ويضيف رحلة.")}`;
  }
  const story = [
    [
      "Yasser",
      "The owner wants a name. I want a number we can defend.|Le patron veut un nom. Moi, je veux un chiffre qu’on peut défendre.|المول يحب اسم. أنا نحب رقم نقدروا نبرّروه.",
      "Kūro",
      "Two receipts. Same amount. Only one smells like fresh ink.|Deux reçus, même somme. Un seul sent l’encre fraîche.|زوج وصولات بنفس المبلغ. غير واحد فيه ريحة الحبر الجديد.",
    ],
    [
      "Kūro",
      "He keeps saying “I saw it.” Ask him what was actually on screen.|Il répète « je l’ai vu ». Demande-lui ce que son écran affichait.|راهو يعاود «شفتو». سقسيه واش كان باين في الشاشة.",
      "Yasser",
      "Show him a document. Let him correct us before we correct him.|Montre-lui une pièce. Laisse-le nous corriger avant de le corriger.|ورّيلو وثيقة. خلّيه يصحّحلنا قبل ما نصحّحولو.",
    ],
    [
      "Yasser",
      "The label says one thing. The scanner has its own clock.|L’étiquette dit une chose. Le lecteur a sa propre horloge.|الملصق يقول حاجة والقارئ عندو ساعتو وحدو.",
      "Kūro",
      "Even a broken clock is right twice a day. This one just runs fast.|Même une horloge arrêtée tombe juste deux fois par jour. Celle-ci avance.|حتى الساعة الواقفة تصيب زوج مرات في النهار. هاذي غير تسبق.",
    ],
    [
      "Kūro",
      "If the van turns back, do twelve boxes disappear from stock?|Si le fourgon revient, les douze cartons disparaissent du stock ?|إذا رجعت الشاحنة، الكرطونات يضيعوا؟",
      "Yasser",
      "Write two separate ledgers. Never charge the same parcel for both futures.|Fais deux comptes séparés. Le même colis ne peut pas vivre deux avenirs.|دير زوج حسابات. نفس الطرد ما يعيشْش زوج نهايات.",
    ],
    [
      "Yasser",
      "The buyer might be honest. The order might still be unpaid.|Le client peut être honnête et la commande encore impayée.|الزبون يقدر يكون صادق والطلب مازال ما تخلّصش.",
      "Kūro",
      "Before you call, tell me what evidence would change your mind.|Avant d’appeler, dis-moi quelle preuve te ferait changer d’avis.|قبل ما تعيط، واش هو الدليل اللي يبدّل رأيك؟",
    ],
    [
      "Kūro",
      "The afternoon shift left a single deposit for two orders. Your desk now.|L’équipe de l’après-midi a laissé un versement pour deux commandes. À toi.|جماعة العشية خلّاو دفعة وحدة لزوج طلبيات. دورك.",
      "Yasser",
      "I’ll seal the answer until you sign the sheet.|Je garde la réponse sous pli jusqu’à ta signature.|نخلي الجواب في الظرف حتى تمضي.",
    ],
  ];
  const witnesses = [
    [
      "Samir|Samir|سمير",
      "What did you see?|Qu’as-tu vu ?|واش شفت؟",
      "Just the amount. In the details I can see the other order now. I tapped paid myself.|Juste le montant. Dans le détail je vois maintenant l’autre commande. C’est moi qui ai coché payé.|غير المبلغ. كي فتحت التفاصيل بان الطلب الآخر. أنا اللي علّمت مدفوع.",
      "I can’t see what the bank posted from that. Show me the receiving account.|Ça ne montre pas le crédit reçu. Montre-moi le compte du magasin.|هاذي ما تبينش واش دخل. ورّيني حساب المحل.",
      2,
    ],
    [
      "Amari|Amari|عماري",
      "What did you submit?|Qu’avez-vous validé ?|واش صادقت عليه؟",
      "I chose 14:00. The app says scheduled. I thought that meant it was done.|J’ai choisi 14 h. L’appli indique « programmé ». Je pensais que c’était réglé.|اخترت الزوج تاع العشية. كتبلي مبرمج، حسبتو خلاص.",
      "Can you show me the image I sent you?|Vous pouvez me montrer mon envoi ?|تورّيني الصورة اللي بعثتها؟",
      1,
    ],
    [
      "Nadia|Nadia|نادية",
      "Can I trust these times?|Les heures sont fiables ?|نقدر نعتمد على هاد الأوقات؟",
      "Only the loading scanner is fast. At 10:00 office time it showed 10:18. The label and manual status use office time.|Seul le lecteur de chargement avance. À 10 h au bureau il affichait 10 h 18. Étiquette et saisie manuelle sont à l’heure du bureau.|غير قارئ التحميل يسبق. على العشرة في المكتب كان يبيّن عشرة وثمنطاش. الملصق والحالة بتوقيت المكتب.",
      "I need the dispatch log to identify the device.|Il me faut le journal des départs pour identifier l’appareil.|نحتاج سجل الإرسال باش نعرف الجهاز.",
      3,
    ],
  ];
  const caseTitles =
    "The Missing 48,000 DA|Les 48 000 DA disparus|لغز الـ 48 ألف دج";
  function scene() {
    if (trial()) return hearingScene();
    const row = story[panel],
      k = line * 2;
    return `<div class="scene"><div class="duo ${line ? "react" : ""}" role="img" aria-label="Yasser & Kūro"></div><div><strong>${row[k]}</strong><p>${t(row[k + 1])}</p>${btn("line", "→ " + row[2 - k])}</div></div>`;
  }
  const clock =
    "Van scanner time in office time · HH:MM|Chargement à l’heure du bureau · HH:MM|التحميل بتوقيت المكتب · HH:MM";
  const after =
    "If R82 later posts in full, what changes?|Si R82 est ensuite crédité en totalité, que faire ?|إذا قُيّد R82 كاملًا لاحقًا، ماذا يتغيّر؟";
  const options = [
    "Refund R28|Rembourser R28|إرجاع R28",
    "Match 417, then release|Rapprocher 417 puis livrer|مطابقة 417 ثم التسليم",
    "Charge again|Facturer à nouveau|الفوترة مجددًا",
  ];
  const radio = [
    "11:15 · Delivered. At 14:00 R82 fails. Stock is gone. Rewind to the radio call.|11:15 · Livré. À 14 h R82 échoue. Stock perdu. Revenez à l’appel.|11:15 · تم التسليم. فشل R82 في الثانية. المخزون خرج. أعد الاتصال.",
    "14:00 · R82 failed. The parcel is safe. We can request a replacement payment without delivering twice.|14 h · R82 a échoué. Colis en sécurité. Un nouveau paiement est possible sans double livraison.|14:00 · فشل R82. الطرد محفوظ. يمكن طلب دفع بديل دون تكرار التسليم.",
    "11:08 · Returned. We paid another 600 DA before the scheduled time. Rewind and preserve both options.|11:08 · Retour. 600 DA supplémentaires avant l’échéance. Revenez en arrière pour garder les deux options.|11:08 · إرجاع. دفعنا 600 دج قبل الموعد. ارجع وحافظ على الخيارين.",
  ];
  const charges =
    "What is the maximum extra hold fee that would tie an immediate return if the held parcel is then collected at the depot for free? Compare transport only.|Quel supplément de garde égalerait un retour immédiat si le client retire ensuite gratuitement le colis au dépôt ? Transport uniquement.|ما رسم الانتظار الإضافي الذي يعادل الإرجاع الفوري إذا استلم الزبون الطرد مجانًا من المستودع لاحقًا؟ احسب النقل فقط.";
  const closeout =
    "Closing batch · all amounts DA|Lot de clôture · montants en DA|دفعة الإقفال · بالدينار";
  const rules =
    "Match by reference. The old deposit is outside the batch. A reversed credit cancels its original and incurs no fee. The merchant pays the two listed fees. One amount is obscured. The bank deposit is net. No other movements.|Pointez par référence. L’acompte antérieur est hors lot. Une annulation neutralise son crédit sans frais. Les deux commissions sont à la charge du vendeur. Un montant est masqué. Le versement bancaire est net. Aucun autre mouvement.|طابق بالمرجع. العربون السابق خارج الدفعة. الإلغاء يعكس القيد الأصلي بلا رسوم. يتحمل المتجر العمُولتين. مبلغ واحد محجوب. الإيداع البنكي صافٍ. لا حركات أخرى.";
  const fields = [
    [
      "hidden",
      "Reconstruct the obscured gross credit|Retrouvez le crédit brut masqué|استنتج مبلغ القيد الإجمالي المحجوب",
    ],
    ["balance", "503 · outstanding|503 · reste dû|503 · الباقي"],
    ["second", "530 · outstanding|530 · reste dû|530 · الباقي"],
    [
      "net",
      "503 · cash retained with deposit after fees|503 · encaissement net avec acompte|503 · الصافي مع العربون بعد الرسوم",
    ],
  ];
  const dispatch = [
    "503",
    "530",
    "Both|Les deux|كلاهما",
    "Neither|Aucune|لا أحد",
  ];
  function newExam() {
    const rand = (n) => 1 + Math.floor(Math.random() * n);
    const price = (rand(25) + 30) * 1000,
      dep = rand(8) * 1000,
      disc = rand(9) * 500,
      fee = rand(5) * 100;
    const due = price - dep - disc,
      other = due + rand(5) * 500;
    const roll = rand(4) - 1;
    const x = due - (roll & 1 ? rand(4) * 500 : 0),
      y = other - (roll & 2 ? rand(5) * 500 : 0);
    const bank = x + y - fee - 250;
    s.exam = { price, dep, disc, fee, other, y, bank };
    for (const [k] of fields) delete s.answers[k];
    delete s.answers.release;
  }
  function solve({ price, dep, disc, fee, other, y, bank }) {
    const x = bank + fee + 250 - y,
      balance = price - dep - disc - x,
      second = other - y;
    return {
      hidden: x,
      balance,
      second,
      net: x + dep - fee,
      release: balance ? (second ? 3 : 1) : second ? 0 : 2,
    };
  }
  function exam() {
    const { price, dep, disc, fee, other, y, bank } = s.exam;
    return `<h2>${t(closeout)}</h2><p>${t(rules)}</p>
 <article class="paper"><small>${t("Invoices · price / discount / old deposit|Factures · prix / remise / acompte antérieur|فواتير · السعر / الخصم / العربون السابق")}</small>
 <p dir="ltr">503 · F40 → ${price} / ${disc} / ${dep}<br>530 · F04 → ${other} / 0 / 0</p>
 <small>${t("Batch · entry / reference / gross / fee|Lot · ligne / référence / brut / frais|الدفعة · السطر / المرجع / الإجمالي / الرسوم")}</small>
 <p dir="ltr">01 · F04 / +${y} / 250<br>02 · F40 / +${y} / 0<br>03 · F40 / −${y} / 0 ↩ 02<br>04 · F40 / +████ / ${fee}</p>
 <b>${t("Bank|Banque|البنك")} +${bank} DA</b></article>
 ${fields.map(([k, l]) => amount(k, l)).join("")}
 ${pick("release", "Which orders may leave?|Quelles commandes peuvent partir ?|ما الطلبات التي يمكن إرسالها؟", dispatch)}
 ${submit()}`;
  }
  const links = [
    [
      "Which two records together disprove that R28 settled 417? Use the posted entry and the invoice it references.|Quelles deux pièces réfutent le règlement de 417 par R28 ? Utilisez l’écriture et la facture associée.|ما الوثيقتان اللتان تنفيان تسديد 417 عبر R28؟ استخدم القيد والفاتورة المرتبطة به.",
      "CF",
    ],
    [
      "Which operational record and staff statement together explain the premature status change?|Quel registre opérationnel et quel témoignage interne expliquent ensemble le changement prématuré de statut ?|ما السجل التشغيلي وشهادة الموظف اللذان يفسران تغيير الحالة المبكر؟",
      "DE",
    ],
    [
      "Which two files rule out the label incident as an explanation for this van? Identify both vehicles.|Quelles pièces permettent d’écarter l’incident d’étiquette en identifiant les deux véhicules ?|ما الوثيقتان اللتان تستبعدان حادثة الملصقات بتحديد المركبتين؟",
      "DI",
      "GI",
    ],
    [
      "Which two records establish the outstanding balance at 11:00 without relying on a customer statement?|Quelles pièces établissent le solde à 11 h indépendamment des propos du client ?|ما الوثيقتان اللتان تحددان الرصيد في الحادية عشرة دون الاستناد لأقوال الزبون؟",
      "AC",
    ],
  ];
  function matrix() {
    return (
      "<details><summary>" +
      t(
        "Review the four links|Revoir les quatre liens|مراجعة الروابط الأربعة",
      ) +
      "</summary>" +
      leads
        .map(
          (x, i) =>
            "<p>" +
            t(x) +
            " · <bdi>" +
            esc(s.answers["pair" + i]) +
            "</bdi></p>",
        )
        .join("") +
      "</details>"
    );
  }
  function auditPairs(a) {
    return links.every(([, ...allowed], i) =>
      allowed.includes(
        (a["pair" + i] || "")
          .toUpperCase()
          .replace(/[^A-Z]/g, "")
          .split("")
          .sort()
          .join(""),
      ),
    );
  }

  // The shop is fictional. Each variant starts with the same apparent 36,000 DA.
  const hearingTitle = "The second call|Le deuxième appel|المكالمة الثانية";
  const lines = [
    [
      "Nadia",
      "I’ve got the parcel. Amari is here. I have until 14:15. What do I tell him?|J’ai le colis. Amari est là. J’ai jusqu’à 14 h 15. Je lui dis quoi ?|الطرد عندي وعماري راه هنا. عندي حتى للزوج وربع. واش نقولّو؟",
    ],
    [
      "Amari",
      "The first transfer failed. I sent two more. Look, they add up to thirty-six thousand.|Le premier virement a échoué. J’en ai refait deux. Regarde, ça fait trente-six mille.|التحويل الأول ما فاتش. عاودت بعثت زوج. شوف، المجموع ستة وثلاثين ألف.",
    ],
    [
      "Yasser",
      "I signed the hold. If I’m wrong, he waits. If I’m right and we release it, the shop pays.|C’est moi qui ai bloqué le colis. Si je me trompe, il attend. Si on livre à tort, le magasin paie.|أنا اللي حبست الطرد. إذا غلطت نخليه يستنى، وإذا سلّمنا بالغلط المحل يخلّص.",
    ],
    [
      "Kūro",
      "Everyone keeps showing me a screen. How many independent records do we have?|Tout le monde me montre un écran. Combien de sources indépendantes on a ?|كل واحد يورّيني شاشة. شحال عندنا من مصدر مستقل؟",
    ],
    [
      "Samir",
      "I saw two credits at 14:06. Are you saying I read it wrong again?|J’ai vu deux crédits à 14 h 06. Tu dis que je me suis encore trompé ?|شفت زوج دفعات على الزوج وستة. راك تقول عاودت غلطت؟",
    ],
  ];
  const requests = [
    [
      "Amari · gallery|Amari · galerie|عماري · الصور",
      "Both images show “sent”. The receiving account is cropped.|Les deux images indiquent « envoyé ». Le compte bénéficiaire est coupé.|الصورتان تبيّنان «أُرسل». حساب المستفيد مقصوص.",
    ],
    [
      "Merchant · signed statement|Boutique · relevé signé|المتجر · كشف موقّع",
      "All posted changes since 14:00 through 14:10. Negative rows cancel the referenced credit.|Tous les mouvements comptabilisés de 14 h à 14 h 10. Une ligne négative annule le crédit référencé.|كل القيود من 14:00 إلى 14:10. السطر السالب يلغي الدفعة المشار إليها.",
    ],
    [
      "Nadia · dispatch screen|Nadia · suivi|نادية · شاشة الإرسال",
      "PAID · entered manually at 09:31. No further status change.|PAYÉ · saisi à la main à 09 h 31. Aucun changement depuis.|مدفوع · تسجيل يدوي عند 09:31. لم تتغير الحالة.",
    ],
    [
      "Till · allocation register|Caisse · affectations|الصندوق · سجل التخصيص",
      "Each unique reference is reserved for the listed order. A reservation alone does not prove receipt.|Chaque référence est réservée à la commande indiquée. La réservation seule ne prouve pas le paiement.|كل مرجع مخصّص لطلب محدد. التخصيص وحده لا يثبت الاستلام.",
    ],
  ];
  const claims = [
    "Both credits still count for 417.|Les deux crédits restent acquis à 417.|الدفعتان ما زالتا محسوبتين للطلب 417.",
    "One credit belongs to a different order.|Un crédit concerne une autre commande.|إحدى الدفعتين تخص طلبًا آخر.",
    "A later entry cancels one credit.|Une écriture ultérieure annule un crédit.|قيد لاحق ألغى إحدى الدفعتين.",
  ];
  const endings = [
    "Nadia · I checked both references. Amari has his parcel. We nearly asked him to pay twice.|Nadia · Les deux références concordent. Amari a son colis. On a failli le faire payer deux fois.|نادية · تأكدت من المرجعين. عماري دّى الطرد. كدنا نخلّصوه مرتين.",
    "Nadia · The second order keeps its credit. I’ve held 417 and asked the till to check the allocation with Amari.|Nadia · L’autre commande garde son crédit. Je retiens 417 et la caisse vérifie l’affectation avec Amari.|نادية · الدفعة بقات للطلب الآخر. حبست 417 والصندوق يراجع التخصيص مع عماري.",
    "Nadia · Samir really saw both credits. The reversal came later. We’ll show Amari the correction before discussing the balance.|Nadia · Samir avait bien vu les deux crédits. L’annulation est venue après. On montre la correction à Amari avant de reparler du solde.|نادية · سمير شاف الدفعتين فعلاً. الإلغاء جا من بعد. نورّيو لعماري التصحيح قبل ما نهدروا على الباقي.",
  ];
  const challenge =
    "Suppose the single larger transfer never happened, including any cancellation of it. How much would 417 still owe?|Si le plus gros des deux virements et son éventuelle annulation n’avaient jamais existé, combien resterait-il à payer sur 417 ?|لو لم يحدث التحويل الأكبر ولا إلغاؤه المحتمل، كم كان سيبقى على الطلب 417؟";
  const practiceLabel =
    "Practice the second call|Répéter le deuxième appel|تدريب المكالمة الثانية";
  let practice = false,
    held = null;
  function openHearing(kind = Math.floor(Math.random() * 3)) {
    const small = (7 + Math.floor(Math.random() * 10)) * 1000;
    const values =
      Math.random() < 0.5 ? [small, 36000 - small] : [36000 - small, small];
    s.hearing = {
      kind,
      values,
      target: Math.floor(Math.random() * 2),
      opened: [],
      active: -1,
      turn: 0,
      attempts: 0,
      complete: false,
    };
  }
  const trial = () => panel === 4 && !!s.hearing;
  const refs = ["K17", "K71"];
  function receipt(h, i) {
    const [a, b] = h.values;
    const order = (n) => (h.kind === 1 && h.target === n ? 4710 : 417);
    const rows =
      i === 1
        ? [
            "14:03    K17   +" + a,
            "14:05    K71   +" + b,
            ...(h.kind === 2
              ? ["14:09    " + refs[h.target] + "   −" + h.values[h.target]]
              : []),
          ]
        : i === 3
          ? ["K71   →   № " + order(1), "K17   →   № " + order(0)]
          : [];
    return `<article class="paper"><small>${"KLMN"[i]} / ${t(requests[i][0])}</small><p>${t(requests[i][1])}</p>${rows.length ? '<pre dir="ltr">' + rows.join("\n") + "</pre>" : ""}</article>`;
  }
  function hearingScene() {
    const [name, words] = lines[s.hearing.turn];
    return `<div class="scene"><div class="duo phone" role="img" aria-label="Yasser & Kūro"></div><div><strong>${name} · 14:10</strong><p>${t(words)}</p><div class="row">${lines.map(([who], i) => choice("voice" + i, who, i === s.hearing.turn)).join("")}</div></div></div>`;
  }
  function practiceControls() {
    return `<div class="row">${btn("retryCase", t("Another scenario|Autre scénario|سيناريو آخر"), "go")}${btn("backTrial", t("Back to my case|Retour à ma partie|العودة إلى قضيتي"))}</div>`;
  }
  function debrief(h) {
    const valid = h.values.filter((v, i) => !h.kind || i !== h.target);
    const alternative = valid.filter((v) => v < Math.max(...h.values));
    const line = (values) =>
      '<p dir="ltr">48 000 − 12 000' +
      values.map((v) => " − " + v).join("") +
      " = <b>" +
      values.reduce((due, v) => due - v, 36000) +
      " DA</b></p>";
    return (
      '<article class="paper"><small>' +
      t("Balance at 14:10|Solde à 14 h 10|المتبقي عند 14:10") +
      "</small>" +
      line(valid) +
      "<small>" +
      t(
        "Without the larger transfer|Sans le plus gros virement|دون التحويل الأكبر",
      ) +
      "</small>" +
      line(alternative) +
      "</article>"
    );
  }
  function hearing() {
    const h = s.hearing;
    const lead = `<h2>${t(hearingTitle)}</h2>
 ${practice ? note("Practice only · no saves or XP|Exercice libre · sans sauvegarde ni XP|تدريب فقط · دون حفظ أو نقاط") : ""}
 <p>${t("417 costs 48,000 DA. Yesterday’s 12,000 is safe. R82 failed at 14:00. Only posted, uncancelled credits assigned to 417 count. Release immediately if fully paid. Otherwise hold for review.|417 vaut 48 000 DA. Les 12 000 d’hier restent acquis. R82 a échoué à 14 h. Seuls les crédits comptabilisés, non annulés et affectés à 417 comptent. Livrez dès le règlement intégral. Sinon, retenez le colis pour vérification.|قيمة 417 هي 48 ألف دج. دفعة أمس 12 ألف ثابتة. فشل R82 عند 14:00. تُحسب فقط القيود غير الملغاة والمخصصة لـ417. سلّم فور اكتمال الدفع وإلا علّق للمراجعة.")}</p>`;
    if (h.complete)
      return (
        lead +
        note(endings[h.kind]) +
        debrief(h) +
        receipt(h, 1) +
        receipt(h, 3) +
        (practice ? practiceControls() : done())
      );
    return (
      lead +
      `<h3>${t("Which records would you defend?|Quelles pièces défendriez-vous ?|ما الوثائق التي ستدافع عنها؟")}</h3>
 <div class="files">${requests.map(([title], i) => choice("proof" + i, "KLMN"[i] + " · " + t(title) + (h.opened.includes(i) ? " ✓" : ""), h.active === i)).join("")}</div>
 ${h.active >= 0 ? receipt(h, h.active) : ""}
 ${h.opened
   .filter((i) => i !== h.active)
   .map(
     (i) =>
       "<details><summary>" +
       "KLMN"[i] +
       " · " +
       t(requests[i][0]) +
       "</summary>" +
       receipt(h, i) +
       "</details>",
   )
   .join("")}
 ${field("sources", "Two decisive letters, K–N|Deux lettres décisives, K à N|حرفا الدليلين الحاسمين من K إلى N", s.answers.sources, 6)}
 ${pick("finding", "What happened?|Que s’est-il passé ?|ماذا حدث؟", claims)}
 ${pick("exclude", "Which new credit must be excluded from 417?|Quel nouveau crédit faut-il exclure de 417 ?|أي دفعة جديدة يجب استبعادها من 417؟", [...refs, "Neither|Aucun|لا واحدة"])}
 ${amount("now", "Remaining at 14:10 · DA|Reste à 14 h 10 · DA|الباقي عند 14:10 · دج")}
 ${amount("whatIf", challenge)}
 ${pick("action", "Your instruction|Votre instruction|تعليمتك", ["Hold for review|Retenir pour vérification|تعليق للمراجعة", "Release|Livrer|تسليم"])}
 ${submit()}${practice ? practiceControls() : ""}`
    );
  }
  function defend() {
    const h = s.hearing,
      a = s.answers;
    h.attempts++;
    if (
      ![1, 3].every((i) => h.opened.includes(i)) ||
      (a.sources || "")
        .toUpperCase()
        .replace(/[\s,،+]/g, "")
        .split("")
        .sort()
        .join("") !== "LN"
    )
      return "Yasser · Show me both receipt and ownership. Which records establish each?|Yasser · Prouve la réception et l’affectation. Quelles pièces établissent chacune ?|ياسر · أثبت الاستلام والتخصيص. أي وثيقة تثبت كل واحد؟";
    if (
      a.finding !== String(h.kind) ||
      a.exclude !== String(h.kind ? h.target : 2)
    )
      return "Samir · I checked at 14:06. Compare the final entries with the till before blaming me.|Samir · J’ai vérifié à 14 h 06. Compare la fin du relevé avec la caisse avant de m’accuser.|سمير · شفت على الزوج وستة. قارن آخر القيود بالصندوق قبل ما تلومني.";
    const due = h.kind ? h.values[h.target] : 0;
    const smaller = h.values.indexOf(Math.min(...h.values));
    const hypothetical =
      36000 - (h.kind && h.target === smaller ? 0 : h.values[smaller]);
    if (num(a.now) !== String(due) || num(a.whatIf) !== String(hypothetical))
      return "Kūro · Keep yesterday’s deposit in both timelines. Rebuild each from the remaining entries.|Kūro · Garde l’acompte dans les deux scénarios. Repars des écritures restantes.|كورو · خلّي عربون البارح في الحالتين. عاود احسب بالقيود الباقية.";
    if (a.action !== String(due ? 0 : 1))
      return "Nadia · Does your instruction agree with the balance?|Nadia · Ta consigne correspond au solde ?|نادية · القرار يوافق الباقي؟";
    h.complete = true;
    return "";
  }

  function verdict() {
    if (trial())
      return (
        hearing() +
        (!practice
          ? "<details><summary>" +
            t("Original handoff|Rapport initial|التقرير الأول") +
            '</summary><p dir="auto">' +
            esc(s.answers.report) +
            "</p></details>"
          : "")
      );
    return `<h2>${t("One call to van 6|Un appel au fourgon 6|اتصال واحد بالشاحنة 6")}</h2>
  <p>${t("Protect the stock and minimize avoidable fees. Choose at 11:08.|Protégez le stock en évitant les frais inutiles. Décidez à 11:08.|احمِ المخزون وتجنب التكاليف الزائدة. قرّر عند 11:08.")}</p>
  <div class="row">${["Deliver|Livrer|تسليم", "Hold|Bloquer|تعليق", "Return|Renvoyer|إرجاع"].map((x, i) => choice("call" + i, t(x), s.decision === i)).join("")}</div>
  ${s.step >= 4 ? note(radio[s.decision]) : ""}
  ${pick("counter", after, options)}
  ${pick("cause", "What can you establish?|Que pouvez-vous établir ?|ما الذي يمكنك إثباته؟", ["Deliberate fraud|Fraude délibérée|احتيال متعمد", "Credit matched by amount alone|Rapprochement par montant seul|مطابقة بالمبلغ فقط", "Duplicate parcel|Double envoi|طرد مكرر"])}
  ${pick("rule", "New release rule|Nouvelle règle de remise|قاعدة التسليم الجديدة", ["Require two screenshots|Exiger deux captures|طلب صورتين", "Trust the dispatch flag|Se fier au statut|الاعتماد على الحالة", "Match posted credit, reference and order balance|Rapprocher crédit, référence et solde de commande|مطابقة القيد والمرجع ورصيد الطلب"])}
  ${matrix()}${area("report", "Write a handoff. Cite the two conflicting transfer IDs, amount outstanding and two exhibit letters in brackets, e.g. [A]. Explain your next action. Text is yours to review. Only cited facts and choices are checked.|Rédigez une relève. Citez les deux références contradictoires, le solde et deux pièces entre crochets, ex. [A]. Expliquez la suite. Seuls les faits cités et choix sont contrôlés. Relisez le texte.|اكتب تقريرًا يشرح الإجراء التالي. اذكر مرجعي التحويل المتعارضين والمبلغ المتبقي ورمزي وثيقتين بين قوسين مثل [A]. راجع النص بنفسك. يتم فحص الحقائق المذكورة والاختيارات فقط.", s.answers.report)}
  ${submit()}`;
  }
  const badgeList = (p) =>
    badges
      .map(
        ([icon, title, desc], i) =>
          `<div class="badge ${i < p.step ? "" : "lock"}"><b>${i < p.step ? icon : "◇"}</b><span>${t(title)}<br><span class="dim">${t(desc)}</span></span></div>`,
      )
      .join("");
  function passport(p) {
    return `<section class="pass"><strong dir="ltr">NUMEDIA LABS / LANTERNE 01 • V${p.v ?? 4}</strong>
  <h2><bdi>${esc(p.name)}</bdi></h2>${pet(p)}
  <h3>${t("The Missing 48,000 DA|Les 48 000 DA disparus|لغز الـ 48 ألف دج")}</h3>
  <p>${t("Simulated order investigation · self-reported progress, locally scored. Identity and written reasoning unverified.|Enquête simulée · progression déclarée, score local. Identité et raisonnement écrit non vérifiés.|تحقيق محاكى · تقدم مصرّح به وتقييم محلي. لم يتم التحقق من الهوية أو الاستدلال المكتوب.")}</p>
  ${badgeList(p)}
  <div class="noprint">${shared ? "" : note("Sharing includes alias, pet, path and badge progress only. Anyone with the link can read or modify the snapshot.|Le partage contient pseudo, compagnon, voie et progression uniquement. Toute personne ayant le lien peut lire ou modifier la copie.|المشاركة تضم الاسم المستعار والرفيق والمسار والتقدم فقط. يمكن لأي حامل للرابط قراءة النسخة وتعديلها.")}
  <div class="row">${btn("print", t("Print / PDF|Imprimer / PDF|طباعة / PDF"), "go")}
  ${shared ? "" : btn("export", t("Save passport|Enregistrer le passeport|حفظ الجواز"))}
  ${shared ? btn("home", t("Play|Jouer|العب")) : location.protocol === "file:" ? t("Offline · share the PDF|Hors ligne · partagez le PDF|دون اتصال · شارك ملف PDF") : btn("share", t("Copy link|Copier le lien|نسخ الرابط"))}</div><div id="link"></div></div></section>`;
  }
  function check() {
    const a = s.answers,
      eq = (id, v) => num(a[id]) === String(v);
    if (
      panel === 1 &&
      !(
        s.seen.length === 10 &&
        s.talk.length === 3 &&
        s.pins.slice().sort().join() === "0,2,5"
      )
    )
      return "Check the reading marks, witness confirmations and ownership of each amount.|Contrôlez les lectures, les témoignages confirmés et l’affectation des sommes.|راجع علامات القراءة والشهادات المؤكدة ولمن يعود كل مبلغ.";
    if (
      panel === 2 &&
      (s.order.join() !== "1,3,4,2,0" ||
        a.ref !== "2" ||
        !/^0?9:44$/.test(num(a.time)))
    )
      return "Use one clock across all five events. Validate the reference separately.|Utilisez la même horloge pour les cinq faits. Vérifiez la référence séparément.|وحّد توقيت الأحداث الخمسة وراجع المرجع بشكل مستقل.";
    if (panel === 3) {
      if (!eq("due", 36000) || !eq("other", 0))
        return "Reassign the posted credits using their order IDs.|Réaffectez les crédits selon les numéros de commande.|وزّع الدفعات حسب رقم الطلب.";
      if (!eq("return", 1500) || !eq("cap", 600))
        return "Count both legs of transport.|Comptez les deux trajets.|احسب رحلتي النقل.";
      if (!eq("loss", 14100))
        return "Use stock cost, outbound only and the retained deposit.|Utilisez le coût du stock, l’aller seul et l’acompte conservé.|استخدم تكلفة المخزون والذهاب فقط واطرح العربون.";
    }
    if (panel === 1 && !auditPairs(a)) {
      s.lead = links.findIndex(
        ([, ...keys], j) => !keys.includes(a["pair" + j]),
      );
      return "Check the highlighted question. Your two records must support the same conclusion.|Revoyez la question sélectionnée. Les deux pièces doivent soutenir la même conclusion.|راجع السؤال المحدد. يجب أن تدعم الوثيقتان الاستنتاج نفسه.";
    }
    if (panel === 4 && trial()) {
      const message = defend();
      if (!message) cut = 3 + s.hearing.kind;
      if (message || practice) return message;
      newExam();
    } else if (panel === 4) {
      if (s.decision === null)
        return "Select a radio instruction.|Choisissez une instruction.|اختر تعليمة.";
      if (s.decision !== 1) {
        cut = s.decision;
        return radio[s.decision];
      }
      if (a.counter !== "1" || a.cause !== "1" || a.rule !== "2")
        return "Check the courier terms, Samir’s statement and release policy.|Revoyez les conditions, le vocal et la règle de remise.|راجع شروط الناقل وشهادة سمير وقاعدة التسليم.";
      if (!auditPairs(a))
        return "One or more evidence pairs fail to establish the claim. Recheck the van and reference numbers.|Au moins une paire ne soutient pas la conclusion. Revoyez véhicules et références.|زوج واحد على الأقل لا يدعم الاستنتاج. راجع المركبات والمراجع.";
      const r = (a.report || "")
        .toUpperCase()
        .replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c));
      if (
        !["[B]", "[C]"].every((x) => r.includes(x)) ||
        !/\bR28\b/.test(r) ||
        !/\bR82\b/.test(r) ||
        !/(^|[^0-9])36[ ,٬\u00a0]?000(?![0-9])/.test(r) ||
        (a.report || "").trim().length < 50
      )
        return "Use at least 50 characters. Cite the chat and ledger in brackets, both IDs and the balance in digits.|50 caractères minimum. Citez chat et relevé entre crochets, les deux références et le solde en chiffres.|اكتب 50 حرفًا على الأقل. اذكر رمزي المحادثة والكشف بين قوسين والمرجعين والرصيد بالأرقام.";
      cut = 1;
      openHearing();
      return radio[1];
    }
    if (panel === 5) {
      const result = solve(s.exam);
      if (
        !fields.every(([id]) => eq(id, result[id])) ||
        a.release !== String(result.release)
      )
        return "The batch does not balance. Recheck reversal, prior deposit and fees. Your figures are preserved.|Le lot ne concorde pas. Revoyez annulation, acompte et frais. Calculs conservés.|الدفعة غير متوازنة. راجع الإلغاء والعربون والرسوم. احتفظنا بأرقامك.";
    }

    reward = panel;
    s.step = panel;
    panel++;
    return reward === 4 ? endings[s.hearing.kind] : "";
  }
  function draw() {
    main.classList.remove("investigating");
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    const title = t(caseTitles);
    document.title = title + " · Lanterne";
    const back =
      location.protocol === "file:"
        ? "NUMEDIA LABS"
        : '<a href="../../' +
          (lang === "fr" ? "" : lang + "/") +
          'hub/lanterne/saison-01.html#ep00">← LANTERNE / 01</a>';
    let html = `<header>${back}<div class="row">${langs.map((x, i) => choice("lang" + i, ["EN", "FR", "العربية"][i], lang === x)).join("")}</div></header>`;
    if (shared) {
      main.innerHTML = html + passport(shared);
      return;
    }
    if (!practice)
      html +=
        '<div class="practice">' + btn("practice", t(practiceLabel)) + "</div>";
    html += `<div class="banner"><div class="plate bg${panel < 3 ? 0 : panel < 5 ? 1 : 2}"><div><strong dir="ltr">BBA / ${panel < 4 ? "11:00" : panel === 4 ? (trial() ? "14:10" : "11:08") : "17:30"} • № 417</strong><h1>${title}</h1></div></div>${practice ? '<div class="practice-exit">' + btn("leaveTrial", t("Exit practice|Quitter l’exercice|مغادرة التدريب")) + "</div>" : pet(s)}</div>
  <nav ${practice ? "hidden" : ""}>${titles.map((x, i) => btn("tab" + i, (i > 0 && i <= s.step ? "✓ " : "") + t(x), "", 'aria-pressed="' + (i === panel) + '" ' + (i > 0 && (!s.pet || !s.name || (i === 6 ? s.step === 0 : i > s.step + 1)) ? "disabled" : ""))).join("")}</nav>
  ${warning ? note("Storage unavailable. Keep this tab open.|Stockage indisponible. Gardez cet onglet ouvert.|الحفظ غير متاح. أبقِ الصفحة مفتوحة.") : ""}
  <div role="status">${reward ? '<div class="unlock">' + badges[reward - 1][0] + " " + t(badges[reward - 1][1]) + " · +100 XP · " + esc(s.pet) + " ↑ " + (reward + 1) + "</div>" : ""}${feedback ? note(feedback) : ""}${reward === 4 ? debrief(s.hearing) : ""}</div>`;
    if (panel === 1)
      html +=
        '<section class="desk">' +
        desk() +
        '</section><div class="below">' +
        scene() +
        area("notes", "Private notebook|Carnet privé|دفتر خاص", s.notes) +
        "</div>";
    else if (panel === 6) html += passport(s);
    else
      html += `<div class="layout"><section>${scene()}<small>0${panel} / ${t(titles[panel])}</small>
  ${panel > 0 && panel <= s.step ? note("Completed · review only|Validé · lecture seule|اكتمل · للمراجعة فقط") : ""}
  ${[intake, evidence, timeline, accounts, verdict, exam][panel]()}</section>
  <aside>${panel ? area("notes", "Private notebook|Carnet privé|دفتر خاص", s.notes) : ""}
  ${panel >= 2 && panel < 5 ? "<strong>" + t("Case files|Dossier|الملفات") + "</strong>" + docs.map(([x, y], i) => "<details><summary>" + code(i) + " · " + t(x) + '</summary><p style="white-space:pre-line">' + t(y) + "</p></details>").join("") : ""}
  ${practice ? "" : "<h3>" + t("Skills|Compétences|المهارات") + " · " + s.step + "/5</h3>" + badgeList(s)}</aside></div>`;
    main.innerHTML = practice
      ? html
      : html +
        `<details class="noprint"><summary>${t("Local save|Sauvegarde locale|حفظ محلي")}</summary>${btn("reset", t("Erase this run|Effacer la partie|مسح المحاولة"))}</details>`;
    main.classList.toggle("investigating", panel === 1);
    if (panel === 1) wire();
    if (panel && panel <= s.step)
      main
        .querySelectorAll(
          'section input,section select,section textarea,section button:not([data-act="line"]):not([data-act="next"]):not([data-act^="doc"]):not([data-act^="lead"]):not([data-act^="ask"])',
        )
        .forEach((e) => (e.disabled = true));
  }
  if (typeof renderCourseBoard === "function") {
    renderCourseBoard({
      follow,
      leads,
      cutTitles,
      moveTip,
      lines,
      requests,
      claims,
      endings,
      challenge,
      links,
      story,
      witnesses,
      docs,
      radio,
      badges,
      titles,
      events,
      fields,
      paths,
      caseTitles,
      clock,
      after,
      options,
      charges,
      rules,
      dispatch,
      pet,
      scene,
      t,
      esc,
      preview: (n, l) => {
        panel = n;
        lang = l;
        return [intake, evidence, timeline, accounts, verdict, exam][panel]();
      },
      setup: () => {
        s = fresh();
        newExam();
      },
    });
    return;
  }
  installDesk();
  main.addEventListener("input", (e) => {
    const k = e.target.dataset.id;
    if (!k) return;
    if (["name", "pet", "notes"].includes(k)) s[k] = e.target.value;
    else s.answers[k] = e.target.value;
    save();
  });
  function toggle(list, i) {
    if (list.includes(i)) list.splice(list.indexOf(i), 1);
    else list.push(i);
  }
  main.addEventListener("click", async (e) => {
    const openFiles = Array.from(
      main.querySelectorAll("aside details"),
      (d) => d.open,
    );
    const b = e.target.closest("button");
    if (!b) return;
    const a = b.dataset.act,
      i = Number(a.match(/\d+$/)?.[0]),
      old = panel;
    feedback = "";
    reward = 0;
    const wasTrial = trial();
    if (a === "practice" || a === "retryCase") {
      if (!practice) held = { s, panel, line };
      const prev = practice ? s.hearing.kind : null;
      practice = true;
      s = fresh();
      panel = 4;
      s.step = 3;
      openHearing(
        prev === null
          ? undefined
          : (prev + 1 + Math.floor(Math.random() * 2)) % 3,
      );
    }
    if (a === "leaveTrial" || a === "backTrial") {
      ({ s, panel, line } = held);
      held = null;
      practice = false;
    }
    if (a.startsWith("voice")) s.hearing.turn = i;
    if (a.startsWith("proof")) {
      const h = s.hearing;
      h.active = i;
      if (!h.opened.includes(i)) h.opened.push(i);
    }
    if (a === "export") {
      // Export a script-free, portable card. Never embed storage or freeform case notes.
      const card = main.querySelector(".pass").cloneNode(true);
      card.querySelector(".noprint").remove();
      const css = Array.from(
        document.styleSheets[0].cssRules,
        (rule) => rule.cssText,
      )
        .filter((rule) => !rule.includes("url("))
        .join("\n");
      const html = `<!doctype html><html lang="${lang}" dir="${document.documentElement.dir}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Numedia · 417</title><style>${css}</style><main>${card.outerHTML}</main></html>`;
      const a = document.createElement("a");
      a.download = "Numedia-417.html";
      a.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      return;
    }
    if (a === "print") {
      window.print();
      return;
    }
    if (a === "home") {
      location.hash = "";
      return;
    }
    if (a === "share") {
      const url =
        location.origin +
        location.pathname +
        "?lang=" +
        lang +
        "#p=" +
        encodeURIComponent(JSON.stringify(snapshot()));
      const box = document.getElementById("link");
      try {
        await navigator.clipboard.writeText(url);
        box.textContent = t("Copied|Copié|تم النسخ");
      } catch {
        box.innerHTML = '<input readonly aria-label="URL">';
        box.firstChild.value = url;
        box.firstChild.select();
      }
      return;
    }
    if (a.startsWith("lang")) lang = langs[i];
    if (a.startsWith("path")) s.path = i;
    if (a.startsWith("tab")) panel = i;
    if (a === "quick") {
      s.name = s.name.trim() || t("Guest|Invité|ضيف");
      s.pet = s.pet.trim() || "Nox";
      panel = 1;
    }
    if (a === "begin") {
      s.name = s.name.trim();
      s.pet = s.pet.trim();
      if (!s.name || !s.pet)
        feedback = "Enter both names.|Indiquez les deux noms.|أدخل الاسمين.";
      else panel = Math.min(6, s.step + 1);
    }
    if (a === "line") {
      line = 1 - line;
      main.querySelector(".scene").outerHTML = scene();
      main.querySelector('[data-act="line"]').focus({ preventScroll: true });
      return;
    }
    if (panel === 1) deskClick(a, i);
    if (panel !== old) {
      pending = null;
      moveMode = false;
    }
    if (a.startsWith("ask") && panel === 1) {
      const matched = s.doc === witnesses[i][4];

      s.reply = [i, matched ? 2 : 3];
    }
    if (a === "pin") {
      if (s.pins.length === 3 && !s.pins.includes(s.doc))
        feedback = "Unpin one first.|Détachez une pièce.|ألغِ تثبيت وثيقة أولًا.";
      else toggle(s.pins, s.doc);
    }
    if (a.startsWith("event")) toggle(s.order, i);
    if (a.startsWith("call")) s.decision = i;
    if (a === "next") panel++;
    if (a === "check" && panel === s.step + 1) feedback = check();
    if (
      a === "reset" &&
      confirm(
        t(
          "Erase progress, badges and notes?|Effacer progression, badges et notes ?|مسح التقدم والشارات والملاحظات؟",
        ),
      )
    ) {
      s = fresh();
      panel = 0;
    }
    if (panel === 1 && !s.seen.includes(s.doc)) s.seen.push(s.doc);
    if (panel !== old) {
      line = 0;
      pending = null;
      moveMode = false;
    }
    if (!shared && a !== "leaveTrial" && a !== "backTrial") save();
    const actor = main.querySelector(".duo");
    draw();
    if (
      actor &&
      panel === old &&
      wasTrial === trial() &&
      !["retryCase", "practice", "leaveTrial", "backTrial"].includes(a)
    )
      main.querySelector(".duo")?.replaceWith(actor);
    if (panel === old)
      main
        .querySelectorAll("aside details")
        .forEach((d, j) => (d.open = !!openFiles[j]));
    if (cut !== null) {
      const n = cut;
      cut = null;
      if (!practice) main.querySelector("[role=status]")?.scrollIntoView();
      playCut(n);
      if (practice)
        document
          .querySelector("dialog[open]")
          .addEventListener(
            "close",
            () => main.querySelector(".scene")?.scrollIntoView(),
            { once: true },
          );
    } else if (a.startsWith("proof"))
      main
        .querySelector("section .paper")
        ?.scrollIntoView({ block: "nearest" });
    else if (
      ["practice", "leaveTrial", "retryCase", "backTrial"].includes(a) ||
      (practice && s.hearing.complete)
    )
      main.querySelector(".scene")?.scrollIntoView();
    else if (a.startsWith("ask") && panel === 1)
      interrogate(i, s.reply[1] === 2);
    else if (
      a.startsWith("doc") &&
      panel === 1 &&
      matchMedia("(max-width:800px)").matches &&
      !s.answers["pair" + s.lead] &&
      !pending
    )
      main.querySelector(".paper")?.scrollIntoView({ block: "nearest" });
    else if (panel !== old || feedback)
      main.querySelector(feedback ? "[role=status]" : "nav")?.scrollIntoView();
    else
      main
        .querySelector('[data-act="' + a + '"]')
        ?.focus({ preventScroll: true });
  });
  window.addEventListener("hashchange", () => {
    decode();
    draw();
  });
  if (panel === 1 && !s.seen.includes(s.doc)) s.seen.push(s.doc);
  draw();
})();
