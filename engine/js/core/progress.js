// progress.js — התקדמות, יהלומים, כוכבי אימון, רשימת חיזוק והיסטוריה.
// כללים מאושרים:
// • יהלום אחד לכל מקום במסלול ההרפתקה (station/item), פעם אחת בלבד. משחק חוזר ורענון לא מוסיפים.
// • אין עונש ואין הבדל בתגמול בין הצלחה עצמאית להצלחה אחרי רמז. ההבדל נשמר רק בהיסטוריה.
// • כוכב אימון אחד לכל סבב אימון שהושלם, לפי מזהה הסבב (רענון לא מכפיל).

import { get, save } from './store.js';

const HISTORY_CAP = 2000;

export function profile(pid) { return get().profiles.filter(p => p.id === pid)[0] || null; }

export function islandState(pid, iid) {
  const d = get();
  if (!d.progress[pid]) d.progress[pid] = { location: null, islands: {} };
  const P = d.progress[pid];
  if (!P.islands[iid]) P.islands[iid] = { stationsDone: [], gems: {}, practiceStars: 0, practiceDone: {}, weak: {}, finaleDone: false, trophy: false, session: null };
  if (!P.islands[iid].seen) P.islands[iid].seen = {};
  return P.islands[iid];
}

export function setLocation(pid, loc) {
  const d = get();
  if (!d.progress[pid]) d.progress[pid] = { location: null, islands: {} };
  d.progress[pid].location = loc;
  save();
}
export function location(pid) { const d = get(); return d.progress[pid] ? d.progress[pid].location : null; }

/** מעניק יהלום אם המקום עוד לא קיבל יהלום. מחזיר true רק בהענקה חדשה. */
export function awardGem(pid, iid, slotKey) {
  const st = islandState(pid, iid);
  if (st.gems[slotKey]) return false;
  st.gems[slotKey] = new Date().toISOString();
  return true;
}
export function gemCount(pid, iid) {
  if (iid) return Object.keys(islandState(pid, iid).gems).length;
  const d = get(); const P = d.progress[pid]; if (!P) return 0;
  return Object.keys(P.islands).reduce((n, k) => n + Object.keys(P.islands[k].gems).length, 0);
}
export function starCount(pid) {
  const d = get(); const P = d.progress[pid]; if (!P) return 0;
  return Object.keys(P.islands).reduce((n, k) => n + (P.islands[k].practiceStars || 0), 0);
}
/** כוכב אימון – פעם אחת לכל סבב (לפי מזהה הסבב). */
export function awardPracticeStar(pid, iid, sessionId) {
  const st = islandState(pid, iid);
  if (st.practiceDone[sessionId]) return false;
  st.practiceDone[sessionId] = new Date().toISOString();
  st.practiceStars = (st.practiceStars || 0) + 1;
  return true;
}

export function markStationDone(pid, iid, sid) {
  const st = islandState(pid, iid);
  if (st.stationsDone.indexOf(sid) < 0) st.stationsDone.push(sid);
}

export function addWeak(pid, iid, key) { islandState(pid, iid).weak[key] = new Date().toISOString(); }
export function removeWeak(pid, iid, key) { delete islandState(pid, iid).weak[key]; }
export function weakKeys(pid, iid) { return Object.keys(islandState(pid, iid).weak); }

/** רישום ניסיון בהיסטוריה. outcome: independent | after-hint | after-reveal */
export function recordAttempt(pid, entry) {
  const d = get();
  if (!d.history[pid]) d.history[pid] = [];
  const h = d.history[pid];
  h.push(entry);
  if (h.length > HISTORY_CAP) h.splice(0, h.length - HISTORY_CAP);
}

// ---------- מיומנויות ורמות תמיכה (אי המספרים) ----------
// sup: 4–3 = לומדים יחד · 2 = מתרגלים עם ג׳רלד, עם ציור · 1 = מתרגלים, ציור לפי בקשה · 0 = אני יכולה לבד.
// שתי הצלחות עצמאיות ברצף → פחות תמיכה. חשיפת פתרון → יותר תמיכה. אין ירידה ברמה בגלל רמז.
export const SUP_START = 3;
export function skill(pid, iid, key) {
  const st = islandState(pid, iid);
  if (!st.skills) st.skills = {};
  if (!st.skills[key]) st.skills[key] = { sup: SUP_START, streak: 0, n: 0, ind: 0, order: 0, calc: 0 };
  return st.skills[key];
}
export function levelOf(sup) { return sup >= 3 ? { level: 'learn', vis: true } : sup === 2 ? { level: 'guided', vis: true } : sup === 1 ? { level: 'guided', vis: false } : { level: 'solo', vis: false }; }
export function setSup(pid, iid, key, sup) { const k = skill(pid, iid, key); k.sup = Math.max(0, Math.min(4, sup)); k.streak = 0; }
export function updateSkill(pid, iid, key, outcome, state) {
  const k = skill(pid, iid, key);
  k.n++;
  if (outcome === 'independent') { k.ind++; k.streak++; if (k.streak >= 2) { k.sup = Math.max(0, k.sup - 1); k.streak = 0; } }
  else if (outcome === 'after-reveal') { k.sup = Math.min(4, k.sup + 1); k.streak = 0; }
  else k.streak = 0;
  if (state) { k.order += state.orderErrs || 0; k.calc += state.calcErrs || 0; }
  return k;
}
/** עובדות כפל וחילוק (mul:6x7, div:42:6) – לכל ילד, לא לאי. הכנה למאמן השליפה העתידי. */
export function recordFact(pid, key, ok) {
  if (!key) return;
  const d = get();
  if (!d.progress[pid]) d.progress[pid] = { location: null, islands: {} };
  const P = d.progress[pid]; if (!P.facts) P.facts = {};
  const f = P.facts[key] || (P.facts[key] = { n: 0, ok: 0, last: null });
  f.n++; if (ok) f.ok++; f.last = new Date().toISOString().slice(0, 10);
}
export function facts(pid) { const d = get(); return (d.progress[pid] && d.progress[pid].facts) || {}; }

/** כמה פעמים כל שאלה הופיעה (לגיוון בסבבים חוזרים מתוך מאגר). */
export function markSeen(pid, iid, key) { const st = islandState(pid, iid); st.seen[key] = (st.seen[key] || 0) + 1; }
export function seenMap(pid, iid) { return islandState(pid, iid).seen; }
