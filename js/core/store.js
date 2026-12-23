// store.js — אחסון מקומי, גרסאות סכמה ומיגרציות.
// כל נתוני הילדים נשמרים רק במכשיר (localStorage). שום דבר לא נשלח לשרת.
// כשל כתיבה (למשל חריגה ממגבלת האחסון) לא נבלע בשקט: הוא מדווח למאזינים, והממשק מציג הודעה.

export let KEY = 'li.v1';
/** משחק עצמאי שומר במפתח משלו, כדי לא להתערבב עם איי הלמידה או עם משחקים אחרים באותו דפדפן. */
export function configure(o) { if (o && typeof o.storageKey === 'string' && o.storageKey) KEY = o.storageKey; }
export const SCHEMA = 1;

// מיגרציות עתידיות: MIGRATIONS[n] ממירה נתונים מסכמה n לסכמה n+1.
const MIGRATIONS = {};

let data = null;
let readOnly = false;
let lastError = null;
const listeners = [];

export function defaults() {
  const p = (id, slot, grade, avatar, active, islands) => ({
    id: id, slot: slot, name: '', grade: grade, avatar: avatar, active: active,
    islands: islands, settings: { sound: true, reduceMotion: false }
  });
  return {
    schema: SCHEMA,
    createdAt: new Date().toISOString(),
    // מזהי פרופיל קבועים (p1..p3). השם, הכיתה והאוואטר נקבעים במכשיר באזור ההורים.
    profiles: [p('p1', 1, 3, 'a1', true, ['discovery']), p('p2', 2, 4, 'a2', true, []), p('p3', 3, 3, 'a3', false, [])],
    progress: {},
    history: {},
    imported: {}
  };
}

function storage() {
  try { return window.localStorage; } catch (e) { return null; }
}

export function load() {
  const ls = storage();
  let raw = null;
  try { raw = ls ? ls.getItem(KEY) : null; } catch (e) { report(e, 'read'); }
  if (!raw) { data = defaults(); return data; }
  let parsed = null;
  try { parsed = JSON.parse(raw); } catch (e) { parsed = null; }
  if (!parsed || typeof parsed !== 'object' || typeof parsed.schema !== 'number') {
    // נתונים פגומים: שומרים עותק הצלה ולא דורסים אותו.
    rescue(raw, 'corrupt');
    data = defaults();
    report(new Error('הנתונים השמורים היו פגומים. נשמר עותק הצלה, והמשחק התחיל מחדש.'), 'corrupt');
    return data;
  }
  if (parsed.schema > SCHEMA) {
    // גרסה חדשה יותר של האפליקציה שמרה את הנתונים: לא כותבים עליהם.
    readOnly = true;
    report(new Error('הנתונים נשמרו בגרסה חדשה יותר. הם מוצגים בלי שמירה, כדי לא לפגוע בהם.'), 'newer');
    data = parsed;
    return data;
  }
  if (parsed.schema < SCHEMA) {
    rescue(raw, 'pre-migrate');
    let d = parsed;
    while (d.schema < SCHEMA) {
      const m = MIGRATIONS[d.schema];
      if (!m) break;
      d = m(d);
    }
    parsed = d;
  }
  data = parsed;
  return data;
}

function rescue(raw, why) {
  const ls = storage();
  try { if (ls) ls.setItem('li.rescue.' + why + '.' + Date.now(), raw); } catch (e) { /* אין מקום גם להצלה – מדווח בשמירה הבאה */ }
}

export function get() { return data || load(); }

export function save() {
  if (readOnly) return false;
  const ls = storage();
  if (!ls) { report(new Error('האחסון המקומי לא זמין בדפדפן הזה (אולי מצב גלישה פרטית).'), 'unavailable'); return false; }
  try {
    ls.setItem(KEY, JSON.stringify(data));
    if (lastError) { lastError = null; emit({ ok: true }); }
    return true;
  } catch (e) {
    const quota = e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014);
    report(e, quota ? 'quota' : 'write');
    return false;
  }
}

function report(e, kind) {
  lastError = { kind: kind, message: (e && e.message) || String(e) };
  emit({ ok: false, error: lastError });
}

function emit(ev) { listeners.forEach(fn => { try { fn(ev); } catch (x) { /* ignore */ } }); }
export function onStatus(fn) { listeners.push(fn); }
export function status() { return { readOnly: readOnly, lastError: lastError }; }

// לבדיקות בלבד
export function _reset(d) { data = d || null; readOnly = false; lastError = null; }
