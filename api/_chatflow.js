/**
 * The chat panel's router (2026-12-14, owner's « Full architect rebuild »): what happens to a visitor's message before and
 * after the model, as plain rules that can be tested without it. api/yasser.js uses it in chat mode only; the leading
 * underscore keeps it from being a route.
 *
 * Three jobs, the only things the chat is built to do well (blueprint: https://claude.ai/artifact/JFee3ghuCcL6TZqh7KR4t8):
 *   project  pick a service or package and get to the free Aperçu (then the real Yasser, with a brief)
 *   lesson   explain the section of a course on screen, check it was understood, never answer an exercise
 *   game     rules and controls, then a hint ladder (where to look, what to try, then encouragement only)
 * plus site (where is…, what is…) and other (lore, small talk, off-topic: one short answer, then back to the jobs).
 *
 * Every turn: free checks first (asks for a person, angry words), then the model answers and tags its reply (job, sure,
 * signal), then decide() picks the outcome from those tags and the conversation's state, not from the model's mood:
 *   answer   the reply as written
 *   clarify  the model was not sure: its line is one question and its two follow-ups are the two readings to tap
 *   handoff  the real Yasser takes over: a card with the brief the visitor can edit, WhatsApp or the contact form
 * The state ({job, hint, unsure, off}) lives on the visitor's device with the talk and comes back each turn; it is
 * re-checked here, and nothing in it can unlock anything the rules forbid (the hint ladder only sets how far a hint goes;
 * the solution is never given at any level).
 *
 * Analytics: logTurn() writes one line per turn to the platform's logs (Cloudflare Workers Logs, Vercel runtime logs),
 * no conversation text except, for a question the chat could not answer, the question with numbers and addresses removed
 * (owner's pick: that is how the knowledge pack's gaps are found). scripts/chat-review.mjs reads an export of those lines.
 */

export const JOBS = ['project', 'lesson', 'game', 'site', 'other'];
export const SIGNALS = ['none', 'wants_human', 'frustrated', 'complaint', 'ready', 'sensitive'];
// what the visitor sees on the handoff card, and how pressing it is: now = the card opens at once; offer = the reply
// keeps going and the card sits under it
export const HANDOFF = {
  wants_human: 'now', frustrated: 'now', complaint: 'now',
  ready: 'offer', sensitive: 'offer', unsure: 'offer', loop: 'offer'
};

// the visitor asks for a person, in the three languages and Darija (Latin and Arabic letters)
const HUMAN = /(?<![\p{L}\p{N}])(parler|discuter|échanger|parle|talk|speak|chat)\s+(à|a|avec|to|with)\s+(un\s+|une\s+|a\s+|an\s+)?(vraie?\s+|real\s+)?(humain|human|personne|person|quelqu['’]un\s+de\s+(vrai|réel)|someone\s+real|agent|yasser\s+lui-même|yasser\s+himself)|(?<![\p{L}\p{N}])(un\s+humain|a\s+human|le\s+vrai\s+yasser|the\s+real\s+yasser|real\s+person|vraie\s+personne)(?![\p{L}\p{N}])|شخص\s*حقيقي|إنسان\s*حقيقي|ياسر\s*الحقيقي|بغيت\s*نهدر\s*مع\s*(واحد|ياسر|شخص)|nhder\s+m(a|3)a\s+(yasser|wa7ed|chi\s+wa7ed)/iu;
// plain frustration: the bot failed; stop and hand over. « Tu comprends rien » anywhere; a short angry message (six words
// or fewer) for the rest, so « est-ce inutile d'avoir un logo ? » stays a question
const ANGRY = /(?<![\p{L}\p{N}])(tu\s+(ne\s+)?comprends?\s+rien|vous\s+(ne\s+)?comprenez\s+rien|you\s+(don['’]?t|do\s+not)\s+understand|(tu\s+es|t['’]es|vous\s+êtes|you\s+are|you['’]re|ce\s+(bot|chat)\s+est)\s+(nul|inutile|useless|stupid|bête|pas\s+clair)|ma\s+(fhemt|tfhem)\s+walou)(?![\p{L}\p{N}])|ما\s*(فهمت|تفهم)\s*والو|لا\s*تفهم\s*شيئا/iu;
const SHORT_ANGRY = /(?<![\p{L}\p{N}])(ça\s+sert\s+à\s+rien|inutile|nul(le)?|n['’]importe\s+quoi|useless|pointless|stupid|rubbish|ridicule)(?![\p{L}\p{N}])|بلا\s*فايدة|ما\s*ينفع\s*والو/iu;
// a request for a game hint moves the ladder one step
const HINT = /(?<![\p{L}\p{N}])(indice|hint|aide|aidez|help|bloqu[ée]e?s?|stuck|coinc[ée]e?s?|solution|réponse|answer|qui\s+est\s+(le|la)\s+coupable|culprit)(?![\p{L}\p{N}])|تلميح|مساعدة|عالق|الحل/iu;

// one turn's text, reduced to its words, for the loop check
const words = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((w) => w.length > 2);
const same = (a, b) => {
  const A = new Set(words(a)), B = new Set(words(b));
  if (!A.size || !B.size) return String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  let n = 0; A.forEach((w) => { if (B.has(w)) n++; });
  return n / (A.size + B.size - n) >= 0.7;
};

/** The free checks on the visitor's last message, before any model call: a signal, or null. */
export function preCheck(text) {
  const t = String(text || '');
  if (HUMAN.test(t)) return 'wants_human';
  if (ANGRY.test(t) || (SHORT_ANGRY.test(t) && t.trim().split(/\s+/).length <= 6)) return 'frustrated';
  return null;
}

/** The same question asked again: the last message matches one of the visitor's two before it. */
export function looping(messages) {
  const u = (messages || []).filter((m) => m.role === 'user').map((m) => m.content);
  if (u.length < 2) return false;
  const last = u[u.length - 1];
  return u.slice(-3, -1).some((x) => same(x, last));
}

/** The state the device sent, re-checked: small whole numbers and a job from the list. */
export function readState(s) {
  const n = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
  const o = s && typeof s === 'object' ? s : {};
  return { job: JOBS.includes(o.job) ? o.job : '', hint: n(o.hint, 3), unsure: n(o.unsure, 2), off: n(o.off, 2) };
}

/** Before the model: the game hint ladder moves when the visitor asks for help in a game. */
export function beforeModel(state, text, where) {
  const st = { ...state };
  if ((where === 'game' || where === 'episode' || st.job === 'game') && HINT.test(String(text || ''))) st.hint = Math.min(3, st.hint + 1);
  return st;
}

// how far a hint may go at each step (system block text; the solution is never in it)
export const HINT_RULE = [
  'No hint asked yet: explain rules and controls if asked; if they ask for help, give hint level 1.',
  'Hint level 1: say where to look (a place, a panel, a word on screen). Nothing about what to do there.',
  'Hint level 2: say what to try (one action or one question to ask themselves). Still not the answer or the culprit.',
  'Hint level 3 or more: no more hints. Encourage them, sum up what they already know, and say the answer is theirs to find. Never the solution or the culprit.'
];

/**
 * After the model: the outcome of a turn and the state to keep.
 * tags = {job, sure, signal} from the model (re-checked), pre = the free check's signal, loop = looping(messages).
 * Returns {outcome: 'answer'|'clarify'|'handoff', why, now, steer, state}.
 */
export function decide(tags, state, { pre = null, loop = false } = {}) {
  const job = JOBS.includes(tags && tags.job) ? tags.job : 'other';
  const sure = !(tags && tags.sure === false);
  const signal = SIGNALS.includes(tags && tags.signal) ? tags.signal : 'none';
  const st = { ...state, job };
  st.unsure = sure ? 0 : Math.min(2, st.unsure + 1);
  st.off = job === 'other' ? Math.min(2, st.off + 1) : 0;
  if (job !== 'game') st.hint = 0;
  let why = pre || (signal !== 'none' ? signal : '');
  if (!why && loop) why = 'loop';
  if (!why && st.unsure >= 2) why = 'unsure';
  if (why && HANDOFF[why]) {
    if (why === 'unsure' || why === 'loop') st.unsure = 0;
    return { outcome: 'handoff', why, now: HANDOFF[why] === 'now', steer: false, state: st };
  }
  const steer = st.off >= 2;
  if (steer) st.off = 0;
  return { outcome: sure ? 'answer' : 'clarify', why: '', now: false, steer, state: st };
}

/** A question kept for the gap review: numbers, addresses, links and names after « je suis / je m'appelle » removed. */
export function scrub(text) {
  return String(text || '')
    .replace(/https?:\/\/\S+|www\.\S+/gi, '[lien]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]')
    .replace(/\d[\d\s.,-]*/g, '#')
    .replace(/\b(je\s+m['’]appelle|je\s+suis|my\s+name\s+is|i\s+am|ana|اسمي|أنا)\s+\S+/gi, '$1 [nom]')
    .replace(/\s+/g, ' ').trim().slice(0, 200);
}

/** One line in the platform's logs per event (a turn, a rating, a handoff tap). Never throws. */
export function logTurn(o) {
  try { console.log('chat ' + JSON.stringify({ v: 1, at: new Date().toISOString(), ...o })); } catch { /* logging never breaks a reply */ }
}
