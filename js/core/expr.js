// expr.js — תרגילי חשבון: חישוב לפי סדר הפעולות, ובדיקה אם בחירת פעולה היא הסדר המקובל, דרך חלופית תקינה, או טעות.
// אסימונים: מספרים ופעולות '+', '-', '*', '/'. התצוגה ממירה ל־+ − × :
// אין כאן DOM – משמש גם את המחוללים וגם את הבדיקות.

export const SHOW = { '+': '+', '-': '−', '*': '×', '/': ':', '=': '=', '?': '▢' };
export const isMul = op => op === '*' || op === '/';

/** תוצאת פעולה אחת, או null אם היא לא מספר שלם אי־שלילי (או חילוק באפס / עם שארית). */
export function calc(a, op, b) {
  let r;
  if (op === '+') r = a + b; else if (op === '-') r = a - b; else if (op === '*') r = a * b;
  else if (op === '/') { if (b === 0 || a % b !== 0) return null; r = a / b; }
  else return null;
  return r >= 0 && Math.floor(r) === r ? r : null;
}

/** האינדקס (באסימונים) של הפעולה הבאה לפי הסדר שנלמד בכיתה: קודם כפל/חילוק משמאל לימין, ואחר כך חיבור/חיסור משמאל לימין. */
export function conventionalOp(t) {
  for (let i = 1; i < t.length; i += 2) if (isMul(t[i])) return i;
  return t.length > 1 ? 1 : -1;
}

/** מבצעים את הפעולה שבאינדקס i ומחזירים אסימונים חדשים (או null אם התוצאה לא שלמה/שלילית). */
export function applyAt(t, i) {
  const r = calc(t[i - 1], t[i], t[i + 1]);
  if (r === null) return null;
  return t.slice(0, i - 1).concat([r], t.slice(i + 2));
}

/** פתרון מלא לפי הסדר המקובל: רשימת שלבים [{tokens, at, result}] ותוצאה. null אם שלב כלשהו לא תקין. */
export function solve(t) {
  const steps = []; let cur = t.slice();
  while (cur.length > 1) {
    const i = conventionalOp(cur);
    const next = applyAt(cur, i);
    if (!next) return null;
    steps.push({ tokens: cur, at: i, result: next[i - 1] });
    cur = next;
  }
  return { value: cur[0], steps: steps };
}

/** ערך מדויק (שברים) – כדי לבדוק דרכים חלופיות גם כשתוצאת ביניים לא שלמה. */
function exact(t) {
  // t: מספרים ופעולות; מחזיר [מונה, מכנה] לפי סדר הפעולות
  const terms = []; let sign = 1; let cur = [t[0], 1];
  for (let i = 1; i < t.length; i += 2) {
    const op = t[i], v = t[i + 1];
    if (op === '*') cur = [cur[0] * v, cur[1]];
    else if (op === '/') cur = [cur[0], cur[1] * v];
    else { terms.push([sign * cur[0], cur[1]]); sign = op === '+' ? 1 : -1; cur = [v, 1]; }
  }
  terms.push([sign * cur[0], cur[1]]);
  return terms.reduce((acc, x) => [acc[0] * x[1] + x[0] * acc[1], acc[1] * x[1]], [0, 1]);
}
const same = (a, b) => a[0] * b[1] === b[0] * a[1];

/**
 * האם מותר לבצע עכשיו את הפעולה שבאינדקס i?
 * 'std'  – זה הסדר המקובל בכיתה.
 * 'alt'  – לא הסדר המקובל, אבל תקין מתמטית כאן (למשל 5×3 + 6×4 – אפשר להתחיל מ־6×4).
 * 'order'– טעות סדר: הפעולה מחוברת לכפל/חילוק שעוד לא בוצע, או שהביצוע משנה את התוצאה.
 */
export function judgeChoice(t, i) {
  if (i === conventionalOp(t)) return 'std';
  const op = t[i];
  // חיבור/חיסור לפני שבוצע כל הכפל והחילוק – תמיד טעות סדר (גם אם במקרה יוצא אותו מספר)
  if (!isMul(op)) { for (let k = 1; k < t.length; k += 2) if (isMul(t[k])) return 'order'; }
  const next = applyAt(t, i);
  if (!next) return 'order';
  return same(exact(next), exact(t)) ? 'alt' : 'order';
}

/** פענוח תרגיל שהילדה בנתה מאריחים (מחרוזת אסימונים) – מחזיר אסימונים או null אם לא תקין. */
export function parse(list) {
  const t = []; let num = '';
  for (let k = 0; k < list.length; k++) {
    const c = list[k];
    if (/^[0-9]$/.test(c)) { num += c; continue; }
    if (!num) return null;
    t.push(+num); num = ''; t.push(c);
  }
  if (!num) return null;
  t.push(+num);
  return t;
}

/** ערך לפי סדר הפעולות, גם כשתוצאת ביניים לא שלמה (null אם הערך הסופי לא שלם אי־שלילי). */
export function valueOf(t) { const e = exact(t); if (e[1] === 0) return null; const v = e[0] / e[1]; return v >= 0 && Math.floor(v) === v ? v : null; }

export function show(t) { return t.map(x => (typeof x === 'number' ? String(x) : SHOW[x])).join(' '); }
