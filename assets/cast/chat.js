/* ============================================================
   Numidea Labs — the chat on every page: « Parler à Yasser » (2026-12, owner survey of 2026-11-30, every pick « a »).
   vanilla, no deps. assets/carry.js loads it once the page has loaded (and 404.html by its own tag); it fetches its own
   sheet (chat.css) from this folder.

   · One launcher, always there: a pill with Yasser's face, bottom corner (left in Arabic), from the first screen on, above
     the phone's safe area and any bar fixed to the bottom (the phone's « Accès rapide » tabs). On a phone it is his face
     alone, with a speech mark, so it covers no button; while a game plays (the arcade, the night stall) it is his face
     alone everywhere. It never speaks unasked.
   · One panel: a card above the pill on wide screens, a bottom sheet (75 % of the screen) on phones.
   · Memory: the conversation lives on this device for 7 days (localStorage), so it follows the visitor from page to page
     and tab to tab; « Nouvelle conversation » clears it. Nothing leaves the browser but the question, the page's kind,
     its title and a short note of what is on screen.
   · Page-aware: the route gets the page kind (a fixed list), its title and a note (the section the visitor is reading,
     the rules of the game that is open, or what a page registers with NumideaChat.context(fn)); the server adds its own
     written fact card for that kind of page (api/yasser.js).
   · Honest failure: a failed answer keeps the question, says so, and offers « Réessayer »; after two failures in a row,
     or when the route is off (no key: 503), WhatsApp with the question already written.
   · A real conversation (2026-12-06, owner's « full upgrade »): the route gets chat: true and answers from the site's own
     text (api/_kb.js), at panel length (about 700 characters, short numbered steps), streamed as it is written; it keeps
     a memo, his notes about the visitor (their project, what he advised), on this device with the talk and sent back each
     turn; his last reply may carry two buttons (a place on the site, or WhatsApp with the memo as the brief) and two
     follow-up questions that take the chips' place. « Nouvelle conversation » clears the memo too.
   · Architect pass (2026-12-14, owner's « Full architect rebuild »; blueprint https://claude.ai/artifact/JFee3ghuCcL6TZqh7KR4t8):
     the head says « Yasser · IA » and where the real one answers; the route's router (api/_chatflow.js) may answer,
     clarify (two readings as chips with a red edge) or hand off: a card under his reply with his notes and the visitor's
     last questions, editable, then WhatsApp or the contact form, or « Continuer avec l'IA ». The router's state rides
     in the memory ({st}) and goes back each turn. Under his last reply, « Utile / Pas utile ». Taps are reported to the
     route as events (report()), never the conversation.
   · The dock cast (cast.js) hears it: 'numidea:chat' events ({state: think | reply | fail, emotion, act, kuro}; also listen / idle while typing, talk {text} / done as a line shows) drive his
     face, a pose and Kūro's reaction. Its own card opens this panel.
   API for other parts of the site: NumideaChat.open(prompt?), .close(), .toggle(), .context(fn), .isOpen().
   Not on the legacy theme (classique/, frozen) nor WorkspaceHQ (a product page with its own console and policy).
   ============================================================ */
(function () {
  var d = document, W = window, html = d.documentElement, P = location.pathname;
  if (W.NumideaChat) return;
  if (/^\/(classique|workspacehq)\//.test(P) || /\/embed\//.test(P)) return;
  if (!W.fetch || !d.body || !d.querySelector) return;

  var me = d.currentScript || d.querySelector('script[src*="cast/chat.js"]');
  var src = me ? me.src : '/assets/cast/chat.js';
  var BASE = src.replace(/chat\.js(\?.*)?$/, ''), Q = (src.split('?')[1] ? '?' + src.split('?')[1] : '');
  var RM = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WA = '213672412578';
  var KEY = 'numidea-chat', DAYS = 7, KEEP = 40, SEND = 24;

  var lang = function () { var l = (html.getAttribute('lang') || 'fr').slice(0, 2).toLowerCase(); return l === 'en' || l === 'ar' ? l : 'fr'; };
  var rtl = function () { return html.getAttribute('dir') === 'rtl' || lang() === 'ar'; };

  /* ---------- the words (FR and AR reviewed by the copy thread, 2026-11-30: the interface says « vous »;
     French spaces per BRAND.md: U+00A0 before « : », U+202F before ; ! ?) ---------- */
  var S = {
    fr: {
      here: 'Vous êtes sur : ',
      pill: 'Parler à Yasser', name: 'Yasser', fresh: 'Nouvelle conversation', close: 'Fermer',
      ph: 'Posez votre question…', send: 'Envoyer', think: 'Yasser réfléchit…',
      hello: 'Salut, ici la version IA de Yasser. Je t’aide à choisir une formule pour ton projet, à comprendre une leçon ou à avancer dans un jeu, sans spoiler. Pour le vrai Yasser, c’est WhatsApp.',
      ai: 'IA', real: 'Le vrai Yasser : sur WhatsApp',
      hand: { t: 'Pour le vrai Yasser', lead: 'Ce que je lui transmets, modifiable :', wa: 'Envoyer sur WhatsApp', form: 'Formulaire de contact', stay: 'Continuer avec l’IA', wait: 'Il répond lui-même, au plus tard le jour ouvré suivant.', qs: 'Mes questions : ', label: 'Message pour Yasser' },
      rate: { up: 'Utile', down: 'Pas utile', ask: 'Cette réponse vous a aidé ?', thanks: 'Merci, c’est noté.' },
      jobs: ['Choisir une formule pour mon projet', 'M’expliquer cette page', 'Un indice pour un jeu'],
      err: 'La réponse n’est pas arrivée. Votre message est toujours là.',
      slow: 'Trop de messages d’un coup. Patientez une minute, puis réessayez.',
      off: 'Le chat est en pause. Écrivez-nous sur WhatsApp : réponse le jour ouvré suivant.',
      retry: 'Réessayer', wa: 'Écrire plutôt sur WhatsApp', human: 'Parler à un humain (WhatsApp)',
      ctx: 'Sur cette page : ', form: 'Formulaire de contact', brief: 'Bonjour Yasser, je viens du chat du site. Mon projet : ',
      go: { apercu: 'Demander mon Aperçu gratuit', tarifs: 'Voir les tarifs', travaux: 'Voir les réalisations', studio: 'Ouvrir le Studio', services: 'Les 18 services et leurs prix', lanterne: 'Les cours gratuits', banque: 'Cours : Ma banque sans piège', marque: 'Cours : Le logo vient après', web3: 'Cours : Le web3 sans fumée', argent: 'Cours : Gagner sa vie de loin', route: 'Cours : Le carnet de route', soir: 'Cours : Le cours du soir', outils: 'La boîte à outils', jeu: 'Jouer au jeu de la foire', enquetes: 'Les enquêtes de nuit', kuro: 'Les épisodes de Kūro', carte: 'Ouvrir La Carte', whatsapp: 'Envoyer mon projet sur WhatsApp' }, tab: 'Contact : parler à Yasser', note: 'Réponses écrites par une voix IA. N’y mettez pas de données personnelles.',
      waText: 'Bonjour Numidea Labs, ma question depuis le site : ',
      chips: {
        course: ['Explique-moi cette leçon simplement', 'Donne-moi un exemple concret'],
        game: ['Comment on joue ?', 'Un indice, sans spoiler'],
        episode: ['C’est qui, Kūro ?', 'Un indice, sans spoiler'],
        lanterne: ['Par quel cours commencer ?', 'C’est gratuit ?'],
        tarifs: ['Quelle formule pour mon projet ?', 'C’est quoi, l’Aperçu gratuit ?'],
        any: ['Quel service pour mon projet ?', 'C’est quoi, l’Aperçu gratuit ?']
      }
    },
    en: {
      here: 'You are on: ',
      pill: 'Talk to Yasser', name: 'Yasser', fresh: 'New conversation', close: 'Close',
      ph: 'Ask your question…', send: 'Send', think: 'Yasser is thinking…',
      hello: 'Hi, this is Yasser’s AI version. I can help you pick a package for your project, understand a lesson, or get unstuck in a game without spoilers. For the real Yasser, use WhatsApp.',
      ai: 'AI', real: 'The real Yasser: on WhatsApp',
      hand: { t: 'For the real Yasser', lead: 'What I pass on to him (you can edit it):', wa: 'Send on WhatsApp', form: 'Contact form', stay: 'Keep going with the AI', wait: 'He answers himself, by the next working day.', qs: 'My questions: ', label: 'Message for Yasser' },
      rate: { up: 'Helpful', down: 'Not helpful', ask: 'Did this answer help?', thanks: 'Thanks, noted.' },
      jobs: ['Pick a package for my project', 'Explain this page to me', 'A hint for a game'],
      err: 'The answer didn’t arrive. Your message is still here.',
      slow: 'Too many messages at once. Wait a minute, then try again.',
      off: 'The chat is paused. Message us on WhatsApp: we reply the next working day.',
      retry: 'Try again', wa: 'Message us on WhatsApp instead', human: 'Talk to a human (WhatsApp)',
      ctx: 'On this page: ', form: 'Contact form', brief: 'Hello Yasser, I come from the site chat. My project: ',
      go: { apercu: 'Ask for my free Preview', tarifs: 'See the prices', travaux: 'See the work', studio: 'Open the Studio', services: 'The 18 services and their prices', lanterne: 'The free courses', banque: 'Course: My bank, no traps', marque: 'Course: The logo comes later', web3: 'Course: Web3 without smoke', argent: 'Course: Earning from afar', route: 'Course: The road notebook', soir: 'Course: The evening class', outils: 'The toolbox', jeu: 'Play the fair game', enquetes: 'The night investigations', kuro: 'Kūro’s episodes', carte: 'Open the Map', whatsapp: 'Send my project on WhatsApp' }, tab: 'Contact: talk to Yasser', note: 'Answers are written by an AI voice. Don’t share personal data.',
      waText: 'Hello Numidea Labs, my question from the website: ',
      chips: {
        course: ['Explain this lesson simply', 'Give me a concrete example'],
        game: ['How do I play?', 'A hint, no spoilers'],
        episode: ['Who is Kūro?', 'A hint, no spoilers'],
        lanterne: ['Which course should I start with?', 'Is it free?'],
        tarifs: ['Which package fits my project?', 'What is the free Preview?'],
        any: ['Which service fits my project?', 'What is the free Preview?']
      }
    },
    ar: {
      here: 'أنت الآن في: ',
      pill: 'كلّم ياسر', name: 'ياسر', fresh: 'محادثة جديدة', close: 'إغلاق',
      ph: 'اكتب سؤالك…', send: 'إرسال', think: 'ياسر يفكّر…',
      hello: 'أهلاً، هذه نسخة ياسر بالذكاء الاصطناعي. أساعدك في اختيار باقة لمشروعك، أو فهم درس، أو التقدّم في لعبة من دون حرق الحلّ. لياسر الحقيقي: واتساب.',
      ai: 'ذكاء اصطناعي', real: 'ياسر الحقيقي: على واتساب',
      hand: { t: 'إلى ياسر الحقيقي', lead: 'هذا ما سأنقله إليه، ويمكنك تعديله:', wa: 'أرسل على واتساب', form: 'نموذج التواصل', stay: 'أكمل مع الذكاء الاصطناعي', wait: 'يردّ بنفسه، في يوم العمل التالي على الأكثر.', qs: 'أسئلتي: ', label: 'رسالة إلى ياسر' },
      rate: { up: 'مفيد', down: 'غير مفيد', ask: 'هل أفادك هذا الردّ؟', thanks: 'شكراً، سُجّل.' },
      jobs: ['اختيار باقة لمشروعي', 'اشرح لي هذه الصفحة', 'تلميح للعبة'],
      err: 'لم يصل الردّ. رسالتك ما زالت هنا.',
      slow: 'رسائل كثيرة دفعة واحدة. انتظر دقيقة ثم أعد المحاولة.',
      off: 'الدردشة متوقّفة الآن. راسلنا على واتساب، نردّ في يوم العمل التالي.',
      retry: 'أعد المحاولة', wa: 'أو راسلنا على واتساب', human: 'كلّم شخصاً (واتساب)',
      ctx: 'في هذه الصفحة: ', form: 'نموذج التواصل', brief: 'مرحباً ياسر، أكتب لك من دردشة الموقع. مشروعي: ',
      go: { apercu: 'اطلب معاينتي المجانية', tarifs: 'شاهد الأسعار', travaux: 'شاهد الأعمال', studio: 'افتح الاستوديو', services: 'الخدمات الـ18 وأسعارها', lanterne: 'الدروس المجانية', banque: 'درس: بنكي بلا فخاخ', marque: 'درس: الشعار يأتي لاحقاً', web3: 'درس: الويب 3 بلا دخان', argent: 'درس: الكسب عن بُعد', route: 'درس: دفتر الطريق', soir: 'درس: الدرس المسائي', outils: 'صندوق الأدوات', jeu: 'العب لعبة السوق', enquetes: 'تحقيقات الليل', kuro: 'حلقات كورو', carte: 'افتح الخريطة', whatsapp: 'أرسل مشروعي على واتساب' }, tab: 'تواصل: كلّم ياسر', note: 'الردود تكتبها أداة ذكاء اصطناعي. لا تشارك بيانات شخصية.',
      waText: 'مرحباً Numidea Labs، سؤالي من الموقع: ',
      chips: {
        course: ['اشرح لي هذا الدرس ببساطة', 'أعطني مثالاً ملموساً'],
        game: ['كيف ألعب؟', 'تلميح من دون حرق الحلّ'],
        episode: ['من هو كورو؟', 'تلميح من دون حرق الحلّ'],
        lanterne: ['بأيّ درس أبدأ؟', 'هل الدروس مجانية؟'],
        tarifs: ['أيّ باقة تناسب مشروعي؟', 'ما هي المعاينة المجانية؟'],
        any: ['أيّ خدمة تناسب مشروعي؟', 'ما هي المعاينة المجانية؟']
      }
    }
  };
  var s = function (k) { return (S[lang()] || S.fr)[k]; };

  /* ---------- where the visitor is ---------- */
  var COURSES = /^\/hub\/lanterne\/(argent|banque|cours-du-soir|marque|outils|route|web3|web3-modules)(\.html)?$/;
  function playing() {
    if (html.classList.contains('arc-on') || d.querySelector('.arc-host')) return true;
    var g = d.querySelector('[data-enq]'), sc = g && !g.hidden && g.getAttribute('data-screen');
    return !!(sc && sc !== 'door');
  }
  function kind() {
    if (playing()) return 'game';
    var p = P.replace(/^\/(en|ar)\//, '/');
    if (d.querySelector('meta[name="robots"][content*="noindex"]') && !/^\/(hub|comptoir|legal)\//.test(p)) return 'lost';
    if (p === '/' || p === '/index.html') return 'home';
    if (/^\/tarifs\//.test(p)) return 'tarifs';
    if (/^\/hub\/lanterne\/kuro(\.html)?$/.test(p)) return 'episode';
    if (/^\/hub\/lanterne\/(jeu|enquetes)(\.html)?$/.test(p)) return 'game';
    if (COURSES.test(p)) return 'course';
    if (/^\/hub\/lanterne\//.test(p)) return 'lanterne';
    if (/^\/hub\/bible\//.test(p)) return 'bible';
    if (/^\/hub\/brand\//.test(p) || /^\/scene\//.test(p)) return 'work';
    if (/^\/hub\//.test(p)) return 'studio';
    if (/^\/comptoir\//.test(p)) return 'comptoir';
    if (/^\/carte\//.test(p)) return 'carte';
    if (/^\/legal\//.test(p)) return 'legal';
    return 'other';
  }
  var txt = function (n) { return n ? (n.textContent || '').replace(/\s+/g, ' ').trim() : ''; };
  function title() { return (d.title || '').replace(/\s*[|—]\s*Numidea Labs\s*$/, '').trim().slice(0, 90); }
  var provider = null;
  // what is on the screen, in a few words: a page's own provider, the open game's rules, or the section being read
  function note() {
    try { if (provider) { var v = provider(); if (v) return String(v).slice(0, 360); } } catch (e) {}
    var arc = d.querySelector('.arc-modal,.arc-inline');
    if (arc) return [txt(arc.querySelector('.arc-title')), txt(arc.querySelector('.arc-how')), txt(arc.querySelector('.arc-keys')), txt(arc.querySelector('.arc-live'))].filter(Boolean).join(' / ').slice(0, 360);
    var m = d.querySelector('meta[name="chat-context"]');
    if (m && m.content) return m.content.slice(0, 360);
    var h1 = txt(d.querySelector('main h1, h1'));
    // the last heading above 40 % of the screen: the section the visitor is reading now
    var cur = '', line = innerHeight * .4;
    [].forEach.call(d.querySelectorAll('main h2, main h3, article h2, article h3, section h2'), function (h) {
      var r = h.getBoundingClientRect(); if (r.height && r.top < line) cur = txt(h);
    });
    return (h1 + (cur && cur !== h1 ? ' / ' + cur : '')).slice(0, 360);
  }

  /* ---------- memory: this device, 7 days ---------- */
  var mem = (function () {
    try { var v = JSON.parse(W.localStorage.getItem(KEY) || 'null'); if (v && v.m && Date.now() - (v.t || 0) < DAYS * 864e5) return v; } catch (e) {}
    return { t: Date.now(), m: [], memo: '', st: {} };
  })();
  // where a button of his reply leads (api/yasser.js GO), in the page's language where the page has one
  function goHref(g) {
    var L = lang() === 'fr' ? '' : '/' + lang();
    var map = { apercu: L + '/#contact', tarifs: L + '/tarifs/', travaux: L + '/#work', studio: L + '/hub/', services: L + '/hub/#carte', lanterne: L + '/hub/lanterne/',
      banque: L + '/hub/lanterne/banque.html', marque: L + '/hub/lanterne/marque.html', web3: L + '/hub/lanterne/web3.html', argent: L + '/hub/lanterne/argent.html',
      route: L + '/hub/lanterne/route.html', soir: L + '/hub/lanterne/cours-du-soir.html', outils: L + '/hub/lanterne/outils.html', jeu: L + '/hub/lanterne/jeu.html',
      enquetes: L + '/hub/lanterne/enquetes.html', kuro: L + '/hub/lanterne/kuro.html', carte: '/carte/',
      whatsapp: 'https://wa.me/' + WA + '?text=' + encodeURIComponent(s('brief') + (mem.memo || (lastU() || '')).slice(0, 400)) };
    return map[g] || '';
  }
  var lastU = function () { for (var i = mem.m.length - 1; i >= 0; i--) if (mem.m[i].r === 'u') return mem.m[i].c; return ''; };
  function save() { mem.t = Date.now(); mem.m = mem.m.slice(-KEEP); try { W.localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }
  // the turns the route gets: the last ones, answered or not, alternating, ending on the visitor's
  function history() {
    var out = [];
    mem.m.forEach(function (x) { if (x.r === 'p') return; var role = x.r === 'u' ? 'user' : 'assistant'; if (out.length && out[out.length - 1].role === role) out[out.length - 1].content = x.c; else out.push({ role: role, content: x.c }); });
    out = out.slice(-SEND); while (out.length && out[0].role !== 'user') out.shift();
    return out;
  }
  // the question waiting for an answer: the last turn is the visitor's (an answer failed, or the page changed mid-way)
  var pending = function () { var l = mem.m[mem.m.length - 1]; return l && l.r === 'u'; };

  /* ---------- build ---------- */
  var el = {}, busy = false, fails = 0, lastErr = '', open = false;
  var mk = function (tag, cls, parent, text) { var n = d.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; if (parent) parent.appendChild(n); return n; };
  var css = mk('link'); css.rel = 'stylesheet'; css.href = BASE + 'chat.css' + Q;
  var cssOk = false;   // the launcher stays hidden until its sheet is in: never an unstyled button at the foot of the page
  css.onload = function () { cssOk = true; if (el.root) el.root.hidden = false; };
  d.head.appendChild(css);

  function build() {
    var root = el.root = mk('div', 'nc');
    root.hidden = !cssOk;
    root.setAttribute('data-nosnippet', '');
    root.setAttribute('dir', rtl() ? 'rtl' : 'ltr');
    el.scrim = mk('div', 'nc-scrim', root); el.scrim.hidden = true;
    var pan = el.panel = mk('div', 'nc-panel', root);
    pan.id = 'nc-panel'; pan.hidden = true; pan.setAttribute('role', 'dialog'); pan.setAttribute('aria-labelledby', 'nc-h');
    var head = el.head = mk('div', 'nc-head', pan);
    mk('span', 'nc-face nc-face--head', head).setAttribute('aria-hidden', 'true');
    var hb = mk('div', 'nc-hb', head);
    // honest about what it is (owner's architect pass, 2026-12-14): « Yasser · IA », and where the real one answers
    var h = mk('h2', 'nc-h', hb, s('name') + ' · ' + s('ai')); h.id = 'nc-h';
    mk('p', 'nc-real', hb, s('real'));
    el.ctx = mk('p', 'nc-ctx', hb);
    el.fresh = mk('button', 'nc-hbtn nc-fresh', head); el.fresh.type = 'button'; el.fresh.setAttribute('aria-label', s('fresh')); el.fresh.title = s('fresh');
    el.fresh.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></svg>';
    el.close = mk('button', 'nc-hbtn nc-x', head); el.close.type = 'button'; el.close.setAttribute('aria-label', s('close')); el.close.title = s('close'); mk('span', '', el.close, '×').setAttribute('aria-hidden', 'true');
    el.log = mk('div', 'nc-log', pan); el.log.setAttribute('aria-live', 'polite'); el.log.setAttribute('tabindex', '-1');
    el.chips = mk('div', 'nc-chips', pan);
    var form = el.form = mk('form', 'nc-form', pan);
    el.input = mk('textarea', 'nc-in', form); el.input.rows = 1; el.input.maxLength = 280; el.input.name = 'q'; el.input.autocomplete = 'off';
    el.input.setAttribute('aria-label', s('ph')); el.input.placeholder = s('ph'); el.input.setAttribute('enterkeyhint', 'send');
    el.send = mk('button', 'nc-send', form, s('send')); el.send.type = 'submit';
    mk('p', 'nc-note', pan, s('note'));
    var pill = el.pill = mk('button', 'nc-pill', root); pill.type = 'button';
    pill.setAttribute('aria-expanded', 'false'); pill.setAttribute('aria-controls', 'nc-panel');
    mk('span', 'nc-face', pill).setAttribute('aria-hidden', 'true');
    el.label = mk('span', 'nc-label', pill, s('pill'));
    pill.setAttribute('aria-label', s('pill'));
    d.body.appendChild(root);
    html.classList.add('nc-on');
    tab();
    wire(); render(); watch();
  }

  /* ---------- the phone tabs: the Contact door is Yasser's (owner, 2026-12-05: « Put it in the bottom tab bar ») ----------
     On a phone the « Accès rapide » tabs (.m-tabs, app.js) are always on; a floating face above them covered the end of
     a page's lines and its main button. So the red Contact tab takes his face and opens this panel, whose chips keep the
     contact form one tap away; the floating launcher steps aside while that tab is on screen. Label, size and place of
     the tab do not change (the navbar's words stay theirs); without this script the tab is the plain link it was. */
  function tab() {
    var t = d.querySelector('.m-tabs .m-tab--go');
    if (!t || t.hasAttribute('data-nc-tab')) return;
    el.tab = t; el.tabHref = t.getAttribute('href');
    t.setAttribute('data-nc-tab', ''); t.setAttribute('aria-controls', 'nc-panel'); t.setAttribute('aria-expanded', 'false');
    t.setAttribute('aria-label', s('tab'));
    var ic = t.querySelector('.di'), face = d.createElement('span');
    face.className = 'nc-face nc-face--tab'; face.setAttribute('aria-hidden', 'true');
    if (ic) ic.parentNode.replaceChild(face, ic); else t.insertBefore(face, t.firstChild);
    t.addEventListener('click', function (e) {
      if (!tabOn()) return;   // a wide screen never shows it; if it ever does, it stays the link it was
      e.preventDefault(); open ? hide(false) : show();
    });
  }
  var tabOn = function () { var t = el.tab; if (!t) return false; var r = t.getBoundingClientRect(); return r.width > 0 && r.height > 0; };

  /* ---------- the log ---------- */
  function bubble(who, text) { var p = mk('p', 'nc-m ' + who, el.log, text); return p; }
  function render() {
    el.log.textContent = '';
    if (!mem.m.length) bubble('y', s('hello'));
    var lastY = -1;
    mem.m.forEach(function (x, i) { if (x.r === 'y') lastY = i; });
    mem.m.forEach(function (x, i) {
      // a page mark: where the conversation moved to; shown, never sent as a turn
      if (x.r === 'p') { var hr = mk('p', 'nc-page', el.log); hr.appendChild(d.createTextNode(s('here'))); mk('bdi', '', hr, x.c); return; }
      bubble(x.r, x.c);
      // his last reply's buttons: places on the site, or WhatsApp with his notes as the brief
      if (x.r === 'y' && i === lastY && x.g && x.g.length && !busy) {
        var row = mk('div', 'nc-go', el.log);
        x.g.forEach(function (g) {
          var href = goHref(g), label = (s('go') || {})[g]; if (!href || !label) return;
          var a = mk('a', 'nc-gobtn' + (g === 'whatsapp' ? ' nc-gobtn--wa' : ''), row, label); a.href = href;
          if (g === 'whatsapp') { a.target = '_blank'; a.rel = 'noopener'; } else a.addEventListener('click', function () { hide(false); });
        });
      }
      if (x.r === 'y' && i === lastY && !busy) {
        if (x.h && !x.h.done) handCard(x); else if (x.j) rateRow(x);
      }
    });
    if (busy) el.live = bubble('y is-think', s('think'));
    else if (pending()) errRow(lastErr || 'err');
    chips();
    el.log.scrollTop = el.log.scrollHeight;
  }
  /* ---------- the handoff (owner's architect pass, 2026-12-14) ----------
     The route decided the real Yasser should take over (asked for, frustration, a complaint, ready to start, unsure
     twice, a loop, a personal case). The card shows what goes to him: his notes (the memo) and the visitor's last three
     questions, in a box the visitor can edit; nothing leaves until they tap WhatsApp or the contact form. « Continuer
     avec l'IA » closes the card. Each tap is one event in the logs. */
  function lastQs() { return mem.m.filter(function (x) { return x.r === 'u'; }).slice(-3).map(function (x) { return x.c; }); }
  function brief() {
    var qs = lastQs(), h = s('hand');
    return ((mem.memo ? mem.memo + '\n\n' : '') + (qs.length ? h.qs + '\n- ' + qs.join('\n- ') : '')).slice(0, 900);
  }
  function handCard(x) {
    var h = s('hand'), box = mk('div', 'nc-hand' + (x.h.now ? ' is-now' : ''), el.log);
    box.setAttribute('role', 'group'); box.setAttribute('aria-label', h.t);
    mk('p', 'nc-hand-t', box, h.t);
    mk('p', 'nc-hand-lead', box, h.lead);
    var ta = mk('textarea', 'nc-hand-in', box); ta.rows = 5; ta.maxLength = 900; ta.value = x.h.text || brief(); ta.setAttribute('aria-label', h.label);
    var row = mk('div', 'nc-hand-row', box);
    var wa = mk('a', 'nc-gobtn nc-gobtn--hand', row, h.wa); wa.target = '_blank'; wa.rel = 'noopener';
    var href = function () { wa.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(s('brief') + '\n' + ta.value); };
    href();
    ta.addEventListener('input', function () { x.h.text = ta.value; href(); save(); });
    wa.addEventListener('click', function () { report('handoff_wa', { why: x.h.why, job: x.j }); x.h.done = 1; save(); setTimeout(render, 0); });
    var f = mk('a', 'nc-gobtn nc-gobtn--alt', row, h.form); f.href = el.tabHref || goHref('apercu');
    f.addEventListener('click', function () { report('handoff_form', { why: x.h.why, job: x.j }); x.h.done = 1; save(); hide(false); });
    var stay = mk('button', 'nc-hand-stay', row, h.stay); stay.type = 'button';
    stay.addEventListener('click', function () { report('handoff_stay', { why: x.h.why, job: x.j }); x.h.done = 1; save(); render(); el.input.focus({ preventScroll: true }); });
    mk('p', 'nc-hand-wait', box, h.wait);
  }
  // under his last reply: was it useful? one tap, one log line, then a thank-you in its place
  function rateRow(x) {
    var r = s('rate'), row = mk('div', 'nc-rate', el.log);
    if (x.rt) { mk('span', '', row, r.thanks); return; }
    row.setAttribute('role', 'group'); row.setAttribute('aria-label', r.ask);
    ['up', 'down'].forEach(function (v) {
      var b = mk('button', 'nc-rate-b', row, r[v]); b.type = 'button';
      b.addEventListener('click', function () { x.rt = v; save(); report('rate', { val: v, job: x.j }); render(); });
    });
  }
  // a fire-and-forget event for the logs: the panel's taps, never the conversation
  function report(event, o) {
    try {
      var b = { event: event, page: kind(), lang: lang() }; for (var k in o) if (o[k] != null) b[k] = o[k];
      fetch('/api/yasser', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).catch(function () {});
    } catch (e) {}
  }
  function errRow(k) {
    var box = mk('div', 'nc-err', el.log); box.setAttribute('role', 'status');
    mk('p', '', box, s(k));
    var row = mk('div', 'nc-err-row', box);
    var r = mk('button', 'nc-retry', row, s('retry')); r.type = 'button';
    r.addEventListener('click', function () { send(); });
    if (k === 'off' || fails >= 2) {
      var last = mem.m[mem.m.length - 1];
      var a = mk('a', 'nc-wa', row, s('wa'));
      a.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(s('waText') + (last ? last.c : ''));
      a.target = '_blank'; a.rel = 'noopener';
    }
  }
  function chips() {
    el.chips.textContent = '';
    var lastT = mem.m.filter(function (x) { return x.r !== 'p'; }).pop();
    // busy, a question waiting, or the handoff card open: the card (or the retry) is the one thing to do
    if (busy || pending() || (lastT && lastT.h && !lastT.h.done)) { el.chips.hidden = true; return; }
    el.chips.hidden = false;
    var c = s('chips'), k = kind(), list = c[k] || c.any;
    var last = mem.m.filter(function (x) { return x.r !== 'p'; }).pop();   // a page mark doesn't hide his follow-ups
    if (last && last.r === 'y' && last.n && last.n.length) list = last.n;   // his own follow-ups, fitted to the talk
    if (last && last.r === 'y' && last.s) list = s('jobs');   // two turns off his three jobs: offer them again
    var clar = last && last.r === 'y' && last.o === 'clarify';
    list.forEach(function (q) {
      var b = mk('button', 'nc-chip' + (clar ? ' nc-chip--pick' : ''), el.chips, q); b.type = 'button';
      b.addEventListener('click', function () { if (clar) report('clarify_pick', { job: last.j }); ask(q); });
    });
    if (el.tab && el.tabHref) { var f = mk('a', 'nc-chip', el.chips, s('form')); f.href = el.tabHref; f.addEventListener('click', function () { hide(false); }); }
    var h = mk('a', 'nc-chip nc-chip--wa', el.chips, s('human'));
    h.href = 'https://wa.me/' + WA; h.target = '_blank'; h.rel = 'noopener';
  }
  function context() {
    var t = title();
    el.ctx.textContent = '';
    if (!t) { el.ctx.hidden = true; return; }
    el.ctx.hidden = false;
    el.ctx.appendChild(d.createTextNode(s('ctx')));
    mk('bdi', '', el.ctx, t);   // a Latin title inside Arabic keeps its own direction, the colon stays put
  }

  /* ---------- talking ---------- */
  var talkT = 0, listenT = 0, listening = false;
  var emit = function (detail) { try { W.dispatchEvent(new CustomEvent('numidea:chat', { detail: detail })); } catch (e) {} };
  function ask(q) {
    q = String(q || '').replace(/\s+/g, ' ').trim().slice(0, 280);
    if (!q || busy) return;
    if (pending()) mem.m.pop();   // a new question replaces the one that never got its answer
    /* the conversation follows the visitor across pages (owner, 2026-11-30), so a question asked on another page than
       the last one gets a page mark first (« Vous êtes sur : Tarifs »): the visitor sees where the talk moved, and the
       route answers about the page now on screen (sales page audit, 2026-12-09: a Bible answer came back on the home).
       Marks are never sent as turns. */
    var here = title(), marks = mem.m.filter(function (x) { return x.r === 'p'; });
    if (here && mem.m.some(function (x) { return x.r !== 'p'; }) && (!marks.length || marks[marks.length - 1].c !== here)) mem.m.push({ r: 'p', c: here });
    mem.m.push({ r: 'u', c: q }); save();
    send();
  }
  function send() {
    if (busy || !pending()) return;
    busy = true; lastErr = ''; el.form.setAttribute('aria-busy', 'true'); el.log.setAttribute('aria-busy', 'true'); render();   // the log is read once the line is whole, not piece by piece
    emit({ state: 'think' });
    var body = JSON.stringify({ history: history(), page: kind(), lang: lang(), title: title(), note: note(), memo: mem.memo || '', state: mem.st || {}, chat: true, stream: true });
    var ctl = W.AbortController ? new AbortController() : null, timer = 0;
    var arm = function () { clearTimeout(timer); timer = setTimeout(function () { if (ctl) ctl.abort(); }, 20000); };   // 20 s of silence, not 20 s in all
    arm();
    var shown = '';
    fetch('/api/yasser', { method: 'POST', headers: { 'content-type': 'application/json' }, body: body, signal: ctl ? ctl.signal : undefined })
      .then(function (r) {
        if (!r.ok) throw { k: r.status === 503 ? 'off' : r.status === 429 ? 'slow' : 'err' };
        if (!/ndjson/.test(r.headers.get('content-type') || '') || !r.body || !r.body.getReader) return r.json();
        // the answer as it is written: pieces of the line into his bubble, then the whole reply
        var rd = r.body.getReader(), dec = new TextDecoder(), buf = '', end = null;
        var row = function (l) {
          if (!l.trim()) return; var o = JSON.parse(l);
          if (o.error) throw { k: 'err' };
          if (o.d) {
            shown += o.d;
            if (el.live) { el.live.className = 'nc-m y is-live'; el.live.textContent = shown; el.log.scrollTop = el.log.scrollHeight; }
          }
          if (o.end) end = o.end;
        };
        var pump = function () {
          return rd.read().then(function (x) {
            arm();
            if (x.done) { row(buf); if (!end) throw { k: 'err' }; return end; }
            buf += dec.decode(x.value, { stream: true });
            var k; while ((k = buf.indexOf('\n')) >= 0) { row(buf.slice(0, k)); buf = buf.slice(k + 1); }
            return pump();
          });
        };
        return pump();
      })
      .then(function (res) {
        var line = String((res && res.line) || '').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim().slice(0, 900);
        if (!line) throw { k: 'err' };
        fails = 0;
        var turn = { r: 'y', c: line };
        if (res.go && res.go.length) turn.g = res.go.slice(0, 2);
        if (res.next && res.next.length) turn.n = res.next.slice(0, 2);
        // the router's outcome (api/_chatflow.js): the job, clarify or handoff, and the state that comes back next turn
        if (res.job) turn.j = res.job;
        if (res.outcome && res.outcome !== 'answer') turn.o = res.outcome;
        if (res.handoff && res.handoff.why) turn.h = { why: String(res.handoff.why).slice(0, 20), now: !!res.handoff.now };
        if (res.steer) turn.s = 1;
        if (res.state && typeof res.state === 'object') mem.st = res.state;
        mem.m.forEach(function (x) { delete x.g; delete x.n; delete x.s; if (x.h) x.h.done = 1; });   // only the last reply keeps its buttons, follow-ups and card
        mem.m.push(turn);
        if (typeof res.memo === 'string') mem.memo = res.memo.slice(0, 320);
        save();
        emit({ state: 'reply', emotion: res.emotion, act: res.act, kuro: res.kuro });
        // the line as it appears: talk for about its reading time, then done
        clearTimeout(talkT); emit({ state: 'talk', text: line });
        talkT = setTimeout(function () { emit({ state: 'done' }); }, Math.min(9000, 400 + line.length * 45));
      })
      .catch(function (e) {
        fails++; lastErr = (e && e.k) || 'err';
        emit({ state: 'fail', reason: lastErr });
      })
      .then(function () {
        clearTimeout(timer); busy = false; el.live = null; el.form.removeAttribute('aria-busy'); el.log.removeAttribute('aria-busy'); render();
        if (open && !pending() && hover()) el.input.focus({ preventScroll: true });
      });
  }

  /* ---------- open, close ---------- */
  var hover = function () { return W.matchMedia && W.matchMedia('(hover:hover) and (pointer:fine)').matches; };
  var sheet = function () { return innerWidth < 640; };
  function show(prompt) {
    if (!el.root) return;
    open = true; context(); render();
    el.panel.hidden = false; el.scrim.hidden = !sheet();
    el.root.classList.add('is-open'); html.classList.add('nc-open'); el.pill.setAttribute('aria-expanded', 'true');
    if (el.tab) el.tab.setAttribute('aria-expanded', 'true');
    if (!RM) { el.panel.classList.remove('is-in'); void el.panel.offsetWidth; el.panel.classList.add('is-in'); }
    if (sheet()) html.classList.add('nc-lock');
    if (prompt) { el.input.value = String(prompt).slice(0, 280); grow(); }
    if (hover() || prompt) el.input.focus({ preventScroll: true }); else el.close.focus({ preventScroll: true });
  }
  function hide(back) {
    if (!open) return;
    open = false; el.panel.hidden = true; el.scrim.hidden = true;
    el.root.classList.remove('is-open'); html.classList.remove('nc-open'); el.pill.setAttribute('aria-expanded', 'false');
    html.classList.remove('nc-lock');
    if (el.tab) el.tab.setAttribute('aria-expanded', 'false');
    if (back) (el.root.classList.contains('is-tabbed') ? el.tab : el.pill).focus({ preventScroll: true });
  }
  function grow() { el.input.style.height = 'auto'; el.input.style.height = Math.min(el.input.scrollHeight, 120) + 'px'; }

  function wire() {
    el.pill.addEventListener('click', function () { open ? hide(true) : show(); });
    el.close.addEventListener('click', function () { hide(true); });
    el.scrim.addEventListener('click', function () { hide(true); });
    el.fresh.addEventListener('click', function () { mem.m = []; mem.memo = ''; mem.st = {}; fails = 0; lastErr = ''; save(); render(); el.input.focus({ preventScroll: true }); });
    el.form.addEventListener('submit', function (e) { e.preventDefault(); var q = el.input.value; if (!q.trim() || busy) return; el.input.value = ''; grow(); clearTimeout(listenT); listening = false; ask(q); });
    el.input.addEventListener('input', function () {
      grow();
      // 'listen' while the visitor types (debounced), 'idle' once the box is empty
      clearTimeout(listenT);
      listenT = setTimeout(function () { var on = !!el.input.value.trim(); if (on !== listening) { listening = on; emit({ state: on ? 'listen' : 'idle' }); } }, 250);
    });
    el.input.addEventListener('blur', function () { clearTimeout(listenT); if (listening) { listening = false; emit({ state: 'idle' }); } });
    el.input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); el.form.requestSubmit ? el.form.requestSubmit() : el.form.dispatchEvent(new Event('submit', { cancelable: true })); } });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) { e.stopPropagation(); hide(true); } }, true);
    // the sheet: a swipe down on its head closes it
    var y0 = null;
    el.head.addEventListener('pointerdown', function (e) { if (sheet() && e.pointerType !== 'mouse') y0 = e.clientY; }, { passive: true });
    el.head.addEventListener('pointerup', function (e) { if (y0 != null && e.clientY - y0 > 70) hide(true); y0 = null; }, { passive: true });
    el.head.addEventListener('pointercancel', function () { y0 = null; }, { passive: true });
    // another tab of the same site wrote the conversation: follow it
    W.addEventListener('storage', function (e) { if (e.key !== KEY) return; try { var v = JSON.parse(e.newValue || 'null'); if (v && v.m) { mem = v; if (!busy) render(); } } catch (x) {} });
    W.addEventListener('resize', function () { if (open) { el.scrim.hidden = !sheet(); html.classList.toggle('nc-lock', sheet()); } }, { passive: true });
  }

  /* ---------- out of the way: games, bottom bars, scrolling on a phone ---------- */
  function watch() {
    // and once more 100 ms after the scroll: a bar that a scroll turns on (the Studio's dock, by its observer) arrives a
    // frame or two later, and the launcher follows it with the scroll rather than on the next second's tick
    var settle = 0;
    // on a comic (the story page, Kūro's episode) the art is the page: his face alone, out of the way while the reader
    // reads down, back on the way up and at the end block; with reduced motion it stays, still
    var comic = !!(d.body && d.body.classList.contains('st-story-page')) || /\/hub\/lanterne\/kuro(\.html)?$/.test(location.pathname);
    if (comic) el.root.classList.add('is-comic');
    var y0 = W.scrollY || 0;
    var fold = function () {
      if (!comic || RM) return;
      var y = W.scrollY || 0, end = d.querySelector('.ht-end'), atEnd = false;
      if (end) { var r = end.getBoundingClientRect(); atEnd = r.top < innerHeight && r.bottom > 0; }
      if (innerHeight + y >= d.documentElement.scrollHeight - 4) atEnd = true;
      var hide = !open && !atEnd && y > y0 + 2 && y > 80 && !el.root.contains(d.activeElement);
      var show = atEnd || y < y0 - 2 || y <= 80;
      if (hide && !el.root.classList.contains('is-tucked')) el.root.classList.add('is-tucked');
      else if (show && el.root.classList.contains('is-tucked')) el.root.classList.remove('is-tucked');
      y0 = y;
    };
    el.root.addEventListener('focusin', function () { el.root.classList.remove('is-tucked'); el.root.classList.remove('is-rolling'); });
    // its own lane (owner's visual-sweep pick, 2026-12-08): while the page scrolls the pill folds to the round face, so
    // the words it passes over stay readable, and opens again 700 ms after the scroll stops
    var roll = 0;
    var rolling = function () {
      // phones held upright only (under 700 px wide): on a landscape phone or a tablet the pill is not over the words, and its
      // fold to the round face and back is a shift of a fixed box that the audit counts (cls 0.0106 at 844x390, ceiling 0.01)
      if (open || RM || W.innerWidth >= 700) return;
      if (!el.root.classList.contains('is-rolling')) el.root.classList.add('is-rolling');
      clearTimeout(roll); roll = setTimeout(function () { el.root.classList.remove('is-rolling'); }, 700);
    };
    W.addEventListener('scroll', function () { fold(); rolling(); lift(); clearTimeout(settle); settle = setTimeout(lift, 100); }, { passive: true });
    W.addEventListener('resize', function () { beside(); lift(); room(); }, { passive: true });
    room(); W.addEventListener('load', room);
    // a card that arrives on its own (the cookie card, 25 s in or on the second page) is a child of the body: the launcher
    // steps above it at once, with no scroll needed (2026-12-08: it sat on the card until the visitor scrolled)
    if (W.MutationObserver && d.body) new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) if (ms[i].addedNodes.length || ms[i].removedNodes.length) return lift(); }).observe(d.body, { childList: true });
    var tick = function () {
      var q = playing();
      if (q !== el.root.classList.contains('is-quiet')) el.root.classList.toggle('is-quiet', q);
      beside(); lift();
    };
    tick(); setInterval(tick, 1000);
    if (W.MutationObserver) new MutationObserver(tick).observe(html, { attributes: true, attributeFilter: ['class'] });
    // the dock (cast.js) arrives a moment after load: seat the launcher beside it as it appears, not on the next tick
    if (W.MutationObserver) new MutationObserver(function () { if (!dockSeen && d.querySelector('.cast-dock')) beside(); }).observe(d.body, { childList: true });
  }
  // above any bar fixed to the bottom of the screen under the launcher's corner (the phone's « Accès rapide » tabs, the
  // Studio's bar, a cookie card, the arcade's controls): the corner is probed, so a bar added later is found too; pages
  // can also name theirs with data-chat-avoid
  var liftQ = 0;
  function lift() {
    if (!el.root || liftQ) return;
    liftQ = (W.requestAnimationFrame || setTimeout)(function () { liftQ = 0; measure(); });
  }
  function fixedOf(e) {
    for (var i = 0; e && e !== d.body && e !== html && i < 10; i++, e = e.parentElement) {
      if (el.root.contains(e)) return null;
      if (e.classList && e.classList.contains('cast-dock')) return null;   // the dock sits beside the launcher, not under it
      var cs = getComputedStyle(e); if (cs.position === 'fixed' || (cs.position === 'sticky' && cs.bottom !== 'auto')) return e;   // a bottom-sticky bar, not a top-sticky block passing the corner
    }
    return null;
  }
  // beside the dock figure (cast.js, from 960 px): its buttons' box, read whenever the dock steps in or out
  var dockSeen = null;
  function beside() {
    var dk = d.querySelector('.cast-dock');
    if (dk && dk !== dockSeen && W.MutationObserver) { dockSeen = dk; new MutationObserver(beside).observe(dk, { attributes: true, attributeFilter: ['class', 'hidden'] }); new MutationObserver(beside).observe(dk, { childList: true, subtree: true }); }
    var on = false, off = 0;
    if (dk && innerWidth >= 960 && !dk.hidden && !dk.classList.contains('is-away')) {
      var lo = Infinity, hi = -Infinity;
      [].forEach.call(dk.querySelectorAll('button,a[href]'), function (b) { var r = b.getBoundingClientRect(); if (r.width && r.height) { lo = Math.min(lo, r.left); hi = Math.max(hi, r.right); } });
      if (hi > lo) { on = true; off = Math.round(rtl() ? hi + 10 : innerWidth - lo + 10); }
    }
    var v = off + 'px';
    if (on !== el.root.classList.contains('is-beside')) el.root.classList.toggle('is-beside', on);
    if (on && el.root.style.getPropertyValue('--nc-beside') !== v) el.root.style.setProperty('--nc-beside', v);
  }
  // and room at the foot of the page (same pick): on a page with no bottom bar, the last block of the page grows by the
  // launcher's height, in its own colour, so the last line, a counter or a footer link is never left under it
  var roomed = null;
  function room() {
    if (!el.root || !d.body) return;
    var tb = tabOn(), last = null, k = d.body.children;
    for (var i = k.length - 1; i >= 0; i--) {
      var e = k[i]; if (el.root.contains(e) || e === el.root || e.hidden || /^(SCRIPT|STYLE|TEMPLATE|DIALOG|NOSCRIPT)$/.test(e.tagName)) continue;
      var cs = getComputedStyle(e); if (cs.display === 'none' || cs.position === 'fixed' || cs.position === 'absolute') continue;
      last = e; break;
    }
    if (roomed && (roomed !== last || tb)) { roomed.style.removeProperty('padding-bottom'); roomed.removeAttribute('data-nc-room'); roomed = null; }
    if (!last || tb || roomed === last || last.hasAttribute('data-chat-noroom')) return;
    var pb = parseFloat(getComputedStyle(last).paddingBottom) || 0;
    last.style.setProperty('padding-bottom', (pb + 76) + 'px'); last.setAttribute('data-nc-room', ''); roomed = last;
  }
  function measure() {
    var tb = tabOn();
    if (tb !== el.root.classList.contains('is-tabbed')) { el.root.classList.toggle('is-tabbed', tb); room(); }
    var up = 0, vw = innerWidth, vh = innerHeight, w = Math.min(230, vw - 32), x0 = rtl() ? 16 : vw - 16 - w, x1 = x0 + w;
    if (el.root.classList.contains('is-beside')) { var pr = el.pill.getBoundingClientRect(); if (pr.width) { x0 = pr.left; x1 = pr.right; } }
    var seen = [];
    var take = function (b) {
      if (!b || seen.indexOf(b) >= 0) return; seen.push(b);
      var r = b.getBoundingClientRect(); if (!r.width || !r.height) return;
      if (r.bottom >= vh - 80 && r.top < vh && r.right > x0 && r.left < x1 && r.top > vh * .5) up = Math.max(up, vh - r.top + 8);
    };
    [].forEach.call(d.querySelectorAll('.st-dock.is-on,.st-pad,.st-rchip,.cookie-card,.consent,.arc-bar,.m-tabs.on,[data-chat-avoid]'), take);
    if (d.elementsFromPoint) [x0 + 12, (x0 + x1) / 2, x1 - 12].forEach(function (x) {
      [vh - 12, vh - 40].forEach(function (y) { d.elementsFromPoint(x, y).forEach(function (e) { take(fixedOf(e)); }); });
    });
    // and never over a page's main call to action (the home's « Demander mon Aperçu gratuit » reaches the phone's corner
    // at 390 px): where one crosses the launcher's resting place, the launcher stands just above it
    var pr = el.pill.getBoundingClientRect(), ph = pr.height || 56, px0 = pr.width ? pr.left : x0, px1 = pr.width ? pr.right : x1;
    [].forEach.call(d.querySelectorAll('.btn-primary,[data-chat-clear]'), function (b) {
      if (el.root.contains(b)) return;
      var r = b.getBoundingClientRect(); if (!r.width || !r.height) return;
      var bot = vh - 16 - up, top = bot - ph;
      if (r.right > px0 && r.left < px1 && r.bottom > top && r.top < bot && r.top > vh * .5) up = Math.max(up, vh - r.top + 8);
    });
    var v = Math.round(up) + 'px';
    if (el.root.style.getPropertyValue('--nc-lift') !== v) el.root.style.setProperty('--nc-lift', v);
  }

  /* ---------- his face in the chat follows the chat (2026-12-05) ----------
     The round face (head, pill, phone tab) is the dock's own sprite of the 13 head-rig drawings (yasser.webp, framed
     on the face in chat.css: no new bytes), so the chat and the dock show one Yasser: the rig's skin, no hairsticks (BRAND.md).
     Anime limited animation, the dock's timing table: listen 6 fps, think 5, talk 8 (on threes), react 12 (on twos).
     The mouth follows the words (the dock's text track, now in this file: track() below). Reduced motion: the faces still change with the state, the mouth does not flap. */
  var HF = ['base', 'blink', 'talk-a', 'talk-b', 'glance', 'glance-r', 'smirk', 'laugh', 'yawn', 'half', 'up', 'sip', 'glasses'];
  var HEMO = { neutral: 'base', joy: 'laugh', smug: 'smirk', thinking: 'glasses', focus: 'up', surprised: 'up', annoyed: 'glance', angry: 'glance-r', tired: 'half', sleepy: 'yawn', embarrassed: 'glasses', decisive: 'smirk' };
  var HACT = { coffee: 'sip', nap: 'yawn', celebrate: 'laugh', inspect: 'glasses', shrug: 'glance' };
  var HT = { talk: 125, react: 83 }, faceT = 0, mouthI = 0, replyF = 'base', faceNow = '';
  function face(n) {
    if (!el.root || n === faceNow) return;
    faceNow = n; var i = Math.max(0, HF.indexOf(n));
    [].forEach.call(el.root.querySelectorAll('.nc-face'), function (f) { f.style.setProperty('--f', i); });
    if (el.tab) { var t = el.tab.querySelector('.nc-face'); if (t) t.style.setProperty('--f', i); }
  }
  function quiet() { clearTimeout(faceT); clearInterval(mouthI); mouthI = 0; }
  /* the mouth follows the words (the dock's text track, cast.js mouthTrack, carried here on 2026-12-15 when the hidden
     dock stopped loading: the chat's face kept using it). Three drawings: a vowel opens, a consonant half-opens, a space
     closes, a full stop closes and holds one more tick; two opens in a row become open, half; a third half closes. */
  var VOW = /[aeiouyàâäéèêëîïôöùûüœæاآأإويى]/i, VOWG = /[aeiouyàâäéèêëîïôöùûüœæاآأإويى]/gi, LET = /[a-zÀ-ɏ؀-ۿ]/i, STOP = /[.!?…؟]/;
  function track(text, per) {
    if (W.__castMouth) return W.__castMouth(text, per);
    var ch = Array.from ? Array.from(String(text || '')) : String(text || '').split(''), out = [], i = 0, prev = 'base';
    var n = Math.max(1, Math.round(HT.talk / Math.max(1, per)));   // letters typed in one tick
    while (i < ch.length) {
      var w = ch.slice(i, i + n).join(''), f, v;
      i += n;
      if (STOP.test(w)) { out.push('base', 'base'); prev = 'base'; continue; }
      v = (w.match(VOWG) || []).length;
      f = n === 1 ? (v ? 'talk-b' : LET.test(w) ? 'talk-a' : 'base') : v >= 2 ? 'talk-b' : v === 1 ? 'talk-a' : 'base';
      if (f === 'talk-b' && prev === 'talk-b') f = 'talk-a';
      else if (f === 'talk-a' && prev === 'talk-a' && out[out.length - 2] === 'talk-a') f = 'base';
      out.push(f); prev = f;
    }
    out.push('base');
    return out;
  }
  W.__chatFace = function () { return faceNow; };
  W.addEventListener('numidea:chat', function (e) {
    var x = e.detail || {};
    if (x.state === 'listen') { if (!mouthI) { quiet(); face('glance'); } return; }
    if (x.state === 'idle') { if (!mouthI && !busy) face('base'); return; }
    if (x.state === 'think') { quiet(); face('glasses'); return; }
    if (x.state === 'fail') { quiet(); face('glance'); return; }
    if (x.state === 'reply') {
      quiet(); replyF = HACT[x.act] || HEMO[x.emotion] || 'base';
      if (RM || replyF === faceNow) return face(replyF);
      face('blink'); faceT = setTimeout(function () { face(replyF); }, HT.react);   // the cut through one blink drawing
      return;
    }
    if (x.state === 'talk') {
      if (RM) return;
      var n = String(x.text || '').length, per = Math.max(20, (Math.min(9000, 400 + 45 * n) - 400) / Math.max(1, n));
      var tr = track(x.text, per), k = 0;
      quiet(); face(tr[0]);
      mouthI = setInterval(function () { k += 1; if (k >= tr.length) { quiet(); return face(replyF); } face(tr[k]); }, HT.talk);
      return;
    }
    if (x.state === 'done') { quiet(); face(replyF); }
  });

  W.NumideaChat = {
    open: function (prompt) { show(prompt); }, close: function () { hide(false); },
    toggle: function () { open ? hide(true) : show(); }, isOpen: function () { return open; },
    context: function (fn) { provider = typeof fn === 'function' ? fn : null; }
  };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', build); else build();
})();
