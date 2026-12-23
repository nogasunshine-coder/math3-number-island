// validate.js — בדיקת מבנה ותקינות טכנית של קובץ אי.
// חשוב: זו בדיקה טכנית בלבד. היא לא מוכיחה שהתוכן נכון פדגוגית.
// התוכן נקרא עם JSON.parse ומוצג רק כטקסט (textContent). אין הרצת קוד מקובץ תוכן.

export const ACTIVITY_TYPES = ['mc', 'fill', 'sort', 'tf', 'match', 'order', 'gen'];
export const LAYERS = ['pshat', 'rashi', 'midrash', 'glossary', 'class'];
import { GENS } from './gen.js';
export const GENERATORS = Object.keys(GENS); // מחוללי תרגילים (אי המספרים). שאלת type:'gen' נוצרת בזמן ההצגה, ונבדקת ב-tests/gen.test.mjs
const ID = /^[a-z0-9][a-z0-9-]{0,40}$/;
const MAX_TEXT = 400;

// טווחי אימוג׳י שחלק מהם לא מוצגים ב-iOS 12 (Emoji 12 ומעלה). אזהרה בלבד.
const NEW_EMOJI = /[\u{1F7E0}-\u{1F7EB}\u{1F90D}-\u{1F90F}\u{1F971}\u{1F97B}\u{1F9A5}-\u{1F9AA}\u{1F9AE}\u{1F9AF}\u{1F9BA}-\u{1F9BF}\u{1F9C3}-\u{1F9CA}\u{1F9CD}-\u{1F9CF}\u{1FA70}-\u{1FAFF}\u{1F6D5}-\u{1F6D7}\u{1F6DC}-\u{1F6DF}\u{1F6FA}-\u{1F6FC}]/u;

export function validateIsland(isl, ctx) {
  ctx = ctx || {};
  const errors = [], warnings = [];
  const err = (path, msg) => errors.push({ path: path, msg: msg });
  const warn = (path, msg) => warnings.push({ path: path, msg: msg });
  const isStr = v => typeof v === 'string' && v.trim().length > 0;
  const text = (path, v, required) => {
    if (v === undefined || v === null) { if (required) err(path, 'חסר טקסט'); return; }
    if (typeof v !== 'string') { err(path, 'צריך להיות טקסט'); return; }
    if (required && !v.trim()) err(path, 'הטקסט ריק');
    if (v.length > MAX_TEXT) err(path, 'טקסט ארוך מדי (' + v.length + ' תווים, עד ' + MAX_TEXT + ')');
    if (/<\s*\/?\s*[a-z]/i.test(v)) warn(path, 'נראה כמו HTML. הוא יוצג כטקסט רגיל ולא יורץ.');
    if (NEW_EMOJI.test(v)) warn(path, 'יש כאן אימוג׳י שאולי לא יוצג באייפד עם iOS 12');
  };
  const pos = (path, p) => { if (!Array.isArray(p) || p.length !== 2 || p.some(n => typeof n !== 'number' || n < 0 || n > 100)) err(path, 'מיקום צריך להיות [x, y] במספרים בין 0 ל-100'); };

  if (!isl || typeof isl !== 'object' || Array.isArray(isl)) { err('', 'הקובץ אינו אובייקט JSON של אי'); return { ok: false, errors: errors, warnings: warnings }; }
  if (isl.format !== 1) err('format', 'פורמט לא נתמך (צריך להיות 1)');
  if (!isStr(isl.id) || !ID.test(isl.id)) err('id', 'מזהה אי לא תקין: אותיות אנגליות קטנות, ספרות ומקף');
  if (!isStr(isl.contentVersion)) err('contentVersion', 'חסרה גרסת תוכן');
  text('title', isl.title, true);
  text('subtitle', isl.subtitle, false);
  text('description', isl.description, false);
  text('welcome', isl.welcome, false); text('trail', isl.trail, false);
  if (isl.grade !== undefined && (typeof isl.grade !== 'number' || isl.grade < 1 || isl.grade > 12)) err('grade', 'כיתה צריכה להיות מספר בין 1 ל-12');
  if (!isStr(isl.theme)) err('theme', 'חסרה ערכת עיצוב');
  else if (ctx.themes && !ctx.themes[isl.theme]) warn('theme', 'ערכת העיצוב "' + isl.theme + '" לא קיימת. תשמש ערכת ברירת מחדל.');
  if (!isl.map || typeof isl.map !== 'object') err('map', 'חסר מידע מפה');
  else {
    if (!Array.isArray(isl.map.path) || isl.map.path.length < 2) err('map.path', 'השביל צריך לפחות 2 נקודות');
    else isl.map.path.forEach((p, i) => pos('map.path[' + i + ']', p));
    if (isl.map.start) pos('map.start', isl.map.start);
  }
  if (!Array.isArray(isl.stations) || !isl.stations.length) { err('stations', 'אין תחנות'); return done(); }

  const sIds = {}; const keys = {};
  isl.stations.forEach((st, si) => {
    const sp = 'stations[' + si + ']';
    if (!st || typeof st !== 'object') { err(sp, 'תחנה לא תקינה'); return; }
    if (!isStr(st.id) || !ID.test(st.id)) err(sp + '.id', 'מזהה תחנה לא תקין');
    else if (sIds[st.id]) err(sp + '.id', 'מזהה תחנה כפול: ' + st.id);
    else sIds[st.id] = 1;
    text(sp + '.title', st.title, true);
    pos(sp + '.pos', st.pos);
    if (st.round !== undefined && (typeof st.round !== 'number' || st.round < 1)) err(sp + '.round', 'round צריך להיות מספר חיובי');
    if (st.skill !== undefined && !isStr(st.skill)) err(sp + '.skill', 'skill צריך להיות טקסט');
    if (!Array.isArray(st.items) || !st.items.length) { err(sp + '.items', 'אין שאלות בתחנה'); return; }
    const iIds = {};
    st.items.forEach((it, ii) => {
      const p = sp + '.items[' + ii + ']';
      if (!it || typeof it !== 'object') { err(p, 'שאלה לא תקינה'); return; }
      if (!isStr(it.id) || !ID.test(it.id)) err(p + '.id', 'מזהה שאלה לא תקין');
      else if (iIds[it.id]) err(p + '.id', 'מזהה שאלה כפול בתחנה: ' + it.id);
      else { iIds[it.id] = 1; const k = st.id + '/' + it.id; if (keys[k]) err(p + '.id', 'מזהה כפול: ' + k); keys[k] = 1; }
      if (ACTIVITY_TYPES.indexOf(it.type) < 0 && it.type !== 'generator') { err(p + '.type', 'סוג פעילות לא מוכר: ' + it.type); return; }
      if (it.type === 'gen') { if (GENERATORS.indexOf(it.gen) < 0) err(p + '.gen', 'מחולל לא מוכר: ' + it.gen); if (it.opts !== undefined && (typeof it.opts !== 'object' || Array.isArray(it.opts))) err(p + '.opts', 'opts צריך להיות אובייקט'); return; }
      if (it.source !== 'worksheet' && it.source !== 'extension') warn(p + '.source', 'כדאי לסמן source: worksheet או extension');
      if (it.needsReview !== undefined && (typeof it.needsReview !== 'object' || !isStr(it.needsReview.note))) err(p + '.needsReview', 'needsReview צריך לכלול note');
      if (!Array.isArray(it.hints) || !it.hints.length) warn(p + '.hints', 'אין רמז לשאלה');
      else it.hints.forEach((h, hi) => text(p + '.hints[' + hi + ']', h, true));
      if (it.explain !== undefined) text(p + '.explain', it.explain, false);
      if (it.topic !== undefined && !isStr(it.topic)) err(p + '.topic', 'topic צריך להיות טקסט');
      if (it.layer !== undefined && LAYERS.indexOf(it.layer) < 0) err(p + '.layer', 'שכבה לא מוכרת: ' + it.layer);
      if (it.prompt !== undefined && it.type !== 'mc' && it.type !== 'sort') text(p + '.prompt', it.prompt, false);
      if (it.type === 'mc') {
        text(p + '.prompt', it.prompt, true);
        if (!Array.isArray(it.options) || it.options.length < 2) err(p + '.options', 'צריך לפחות 2 תשובות');
        else {
          const seen = {};
          it.options.forEach((o, oi) => { text(p + '.options[' + oi + '].text', o && o.text, true); if (o && seen[o.text]) err(p + '.options[' + oi + ']', 'תשובה כפולה: ' + o.text); if (o) seen[o.text] = 1; });
          if (!seen[it.answer]) err(p + '.answer', 'התשובה "' + it.answer + '" לא נמצאת בין האפשרויות');
        }
      } else if (it.type === 'fill') {
        text(p + '.sentence', it.sentence, true);
        if (typeof it.sentence === 'string' && it.sentence.split('___').length !== 2) err(p + '.sentence', 'במשפט צריך להיות בדיוק מקום ריק אחד (___)');
        if (!Array.isArray(it.words) || it.words.length < 2) err(p + '.words', 'צריך לפחות 2 מילים בבנק');
        else {
          const seen = {}; it.words.forEach((w, wi) => { text(p + '.words[' + wi + ']', w, true); if (seen[w]) err(p + '.words[' + wi + ']', 'מילה כפולה: ' + w); seen[w] = 1; });
          if (!seen[it.answer]) err(p + '.answer', 'התשובה "' + it.answer + '" לא נמצאת בבנק המילים');
        }
      } else if (it.type === 'sort') {
        text(p + '.prompt', it.prompt, true);
        const cats = {};
        if (!Array.isArray(it.categories) || it.categories.length < 2) err(p + '.categories', 'צריך לפחות 2 קבוצות');
        else it.categories.forEach((c, ci) => { if (!c || !isStr(c.id)) err(p + '.categories[' + ci + ']', 'לקבוצה חסר id'); else if (cats[c.id]) err(p + '.categories[' + ci + ']', 'קבוצה כפולה: ' + c.id); else cats[c.id] = 1; text(p + '.categories[' + ci + '].label', c && c.label, true); });
        if (!Array.isArray(it.items) || !it.items.length) err(p + '.items', 'אין פריטים למיון');
        else it.items.forEach((x, xi) => { text(p + '.items[' + xi + '].text', x && x.text, true); if (x && !cats[x.category]) err(p + '.items[' + xi + '].category', 'הקבוצה "' + (x && x.category) + '" לא קיימת'); if (x && x.hint !== undefined) text(p + '.items[' + xi + '].hint', x.hint, false); });
      } else if (it.type === 'tf') {
        text(p + '.statement', it.statement, true);
        if (typeof it.answer !== 'boolean') err(p + '.answer', 'בנכון/לא נכון התשובה צריכה להיות true או false');
      } else if (it.type === 'match') {
        text(p + '.prompt', it.prompt, true);
        if (!Array.isArray(it.pairs) || it.pairs.length < 2) err(p + '.pairs', 'צריך לפחות 2 זוגות');
        else {
          const sl = {}, sr = {};
          it.pairs.forEach((x, xi) => {
            text(p + '.pairs[' + xi + '].left', x && x.left, true); text(p + '.pairs[' + xi + '].right', x && x.right, true);
            if (x && sl[x.left]) err(p + '.pairs[' + xi + ']', 'מילה כפולה: ' + x.left);
            if (x && sr[x.right]) err(p + '.pairs[' + xi + ']', 'פירוש כפול: ' + x.right);
            if (x) { sl[x.left] = 1; sr[x.right] = 1; }
          });
          if (it.pairs.length > 6) warn(p + '.pairs', 'יותר מ-6 זוגות קשה לקרוא בטלפון');
        }
      } else if (it.type === 'order') {
        text(p + '.prompt', it.prompt, true);
        if (!Array.isArray(it.items) || it.items.length < 2) err(p + '.items', 'צריך לפחות 2 פריטים לסידור');
        else { const seen = {}; it.items.forEach((x, xi) => { text(p + '.items[' + xi + ']', x, true); if (seen[x]) err(p + '.items[' + xi + ']', 'פריט כפול: ' + x); seen[x] = 1; }); }
      } else if (it.type === 'generator') {
        if (GENERATORS.indexOf(it.generator) < 0) err(p + '.generator', 'מחולל לא מוכר: ' + it.generator);
      }
    });
  });
  if (isl.toolbox !== undefined) {
    if (!Array.isArray(isl.toolbox)) err('toolbox', 'ארגז הכלים צריך להיות רשימה');
    else isl.toolbox.forEach((t, ti) => { const tp = 'toolbox[' + ti + ']'; text(tp + '.title', t && t.title, true); text(tp + '.why', t && t.why, true); if (t && t.example && GENERATORS.indexOf(t.example.gen) < 0) err(tp + '.example.gen', 'מחולל לא מוכר'); });
  }
  if (isl.finale) { if (isl.finale.pos) pos('finale.pos', isl.finale.pos); if (isl.finale.count !== undefined && (typeof isl.finale.count !== 'number' || isl.finale.count < 1)) err('finale.count', 'מספר שאלות לא תקין'); }
  return done();
  function done() { return { ok: errors.length === 0, errors: errors, warnings: warnings, note: 'בדיקה טכנית בלבד – לא בדיקה של נכונות התוכן' }; }
}

/** רשימת התוכן שסומן needsReview – להצגה להורה לפני מסירת האי לילדה. */
export function reviewList(isl) {
  const out = [];
  (isl.stations || []).forEach(st => (st.items || []).forEach(it => {
    if (it.needsReview) out.push({ key: st.id + '/' + it.id, station: st.title, note: it.needsReview.note, text: it.prompt || it.sentence });
    (it.items || []).forEach(x => { if (x.needsReview) out.push({ key: st.id + '/' + it.id + ' · ' + x.text, station: st.title, note: x.needsReview.note, text: x.text }); });
  }));
  return out;
}
