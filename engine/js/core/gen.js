// gen.js — מחוללי תרגילים לאי המספרים (כיתה ג׳). לוגיקה טהורה, בלי DOM, נבדקת ב-Node.
//
// כל מחולל מקבל rnd (פונקציה 0..1) ו-opts, ומחזיר שאלה מוכנה לפעילות (steps / ops / build / pickpic / detective).
// כללים קבועים (נבדקים אוטומטית ב-tests/gen.test.js):
//   • כל מספר שמוצג – שלם, אי־שלילי, ועד 100 (תוצאות ותוצאות ביניים).
//   • חילוק – רק במשפחות של לוח הכפל: מחלק 2–10, מנה עד 10, בלי שארית.
//   • כפל – עד 10×10; בתחנת הפירוק גם 11–20 כפול חד־ספרתי (עם מכפלה עד 100).
//   • בלי סוגריים.
// שורת שלב (line): { t:[אסימונים, כולל '=' ו-'?' למקום הריק], a:התשובה למקום הריק, say:'מה עושים' }.

import { solve, valueOf, calc, show, isMul, judgeChoice, conventionalOp } from './expr.js';

export function rng(seed) { // mulberry32
  let a = (seed >>> 0) || 1;
  return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const pick = (r, a) => a[Math.floor(r() * a.length)];
function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
const L = (t, a, say) => ({ t: t, a: a, say: say || '' });
const OPN = { '+': 'חיבור', '-': 'חיסור', '*': 'כפל', '/': 'חילוק' };

// ---------- 1. חיבור עם חציית עשרת ----------
function addPaths(a, b) {
  const s = a + b, paths = [];
  const c = 10 - (a % 10);
  if (a % 10 && b > c) paths.push({ id: 'bridge', name: 'משלימים לעשרת', lines: [
    L([b, '=', c, '+', '?'], b - c, 'כמה חסר ל־' + a + ' כדי להגיע ל־' + (a + c) + '? ' + c + '. מפרקים את ' + b + ' ל־' + c + ' ועוד מה שנשאר.'),
    L([a, '+', c, '=', '?'], a + c, 'מגיעים קודם לעשרת העגולה.'),
    L([a + c, '+', b - c, '=', '?'], s, 'ומוסיפים את מה שנשאר.')],
    visual: { kind: 'line', start: a, jumps: [c, b - c] } });
  const R = Math.ceil(b / 10) * 10, d = R - b;
  if (b > 10 && d >= 1 && d <= 3 && a + R <= 100) paths.push({ id: 'round', name: 'מעגלים ומתקנים', lines: [
    L([b, '+', d, '=', '?'], R, 'מעגלים את ' + b + ' לעשרת הקרובה – קל יותר להוסיף מספר עגול.'),
    L([a, '+', R, '=', '?'], a + R, 'מוסיפים את המספר העגול.'),
    L([a + R, '-', d, '=', '?'], s, 'הוספנו ' + d + ' יותר מדי – אז מורידים אותם.')],
    visual: { kind: 'line', start: a, jumps: [R, -d] } });
  if (b >= 10) { const T = b - b % 10, O = b % 10; paths.push({ id: 'split', name: 'עשרות ואז יחידות', lines: [
    L([a, '+', T, '=', '?'], a + T, 'מוסיפים קודם את העשרות של ' + b + '.'),
    L([a + T, '+', O, '=', '?'], s, 'ואחר כך את היחידות.')],
    visual: { kind: 'line', start: a, jumps: O ? [T, O] : [T] } }); }
  return paths;
}
export function addBridge(r, o) {
  o = o || {};
  for (let k = 0; k < 400; k++) {
    let a = o.a, b = o.b;
    if (a === undefined) { a = ri(r, 12, 88); if (a % 10 < 3) continue; const bo = ri(r, 11 - (a % 10), 9); const bt = o.small ? 0 : ri(r, 0, 4); b = bt * 10 + bo; }
    if (a + b > 100 || (a % 10) + (b % 10) <= 10 && o.a === undefined) continue;
    const paths = addPaths(a, b); if (!paths.length) continue;
    let prim = 0; const want = o.strategy; if (want) { const i = paths.findIndex(p => p.id === want); if (i < 0) { if (o.a === undefined) continue; } else prim = i; }
    return { type: 'steps', skill: o.skill || 'add', tokens: [a, '+', b], answer: a + b, paths: paths, primary: prim,
      hints: ['נסי להשלים קודם לעשרת הקרובה, או לעגל את ' + b + '.', 'אפשר להיעזר בקו המספרים: קפיצה עד העשרת, ואז השאר.'],
      explain: a + ' + ' + b + ' = ' + (a + b) };
  }
  return addBridge(r, { a: 38, b: 27 });
}

// ---------- 2. חיסור עם פריטה ----------
function subPaths(a, b) {
  const s = a - b, paths = [], T = b - b % 10, O = b % 10, x = a - T, c = x % 10;
  if (c && O > c) paths.push({ id: 'bridge', name: 'יורדים לעשרת', lines: (T ? [L([a, '-', T, '=', '?'], x, 'מורידים קודם את העשרות.')] : []).concat([
    L([x, '-', c, '=', '?'], x - c, 'יורדים עד לעשרת העגולה: מורידים ' + c + '.'),
    L([x - c, '-', O - c, '=', '?'], s, 'היינו צריכות להוריד ' + O + '. הורדנו ' + c + ', נשאר להוריד ' + (O - c) + '.')]),
    visual: { kind: 'line', start: a, jumps: (T ? [-T] : []).concat([-c, -(O - c)]) } });
  const R = Math.ceil(b / 10) * 10, d = R - b;
  if (b > 10 && d >= 1 && d <= 3 && a >= R) paths.push({ id: 'round', name: 'מעגלים ומתקנים', lines: [
    L([b, '+', d, '=', '?'], R, 'מעגלים את ' + b + ' לעשרת הקרובה.'),
    L([a, '-', R, '=', '?'], a - R, 'מורידים את המספר העגול.'),
    L([a - R, '+', d, '=', '?'], s, 'הורדנו ' + d + ' יותר מדי – אז מחזירים אותם.')],
    visual: { kind: 'line', start: a, jumps: [-R, d] } });
  if (T && O) paths.push({ id: 'split', name: 'עשרות ואז יחידות', lines: [
    L([a, '-', T, '=', '?'], x, 'מורידים קודם את העשרות.'),
    L([x, '-', O, '=', '?'], s, 'ואחר כך את היחידות.')],
    visual: { kind: 'line', start: a, jumps: [-T, -O] } });
  return paths;
}
export function subBridge(r, o) {
  o = o || {};
  for (let k = 0; k < 400; k++) {
    let a = o.a, b = o.b;
    if (a === undefined) { a = ri(r, 21, 99); if (a % 10 === 0 || a % 10 > 7) continue; const bo = ri(r, (a % 10) + 1, 9); const bt = o.small ? 0 : ri(r, 0, Math.floor(a / 10) - 1); b = bt * 10 + bo; }
    if (b > a || b < 2) continue;
    const paths = subPaths(a, b); if (!paths.length) continue;
    let prim = 0; if (o.strategy) { const i = paths.findIndex(p => p.id === o.strategy); if (i < 0) { if (o.a === undefined) continue; } else prim = i; }
    return { type: 'steps', skill: o.skill || 'sub', tokens: [a, '-', b], answer: a - b, paths: paths, primary: prim,
      hints: ['נסי לרדת קודם עד העשרת העגולה, או לעגל את ' + b + '.', 'קו המספרים עוזר: קפיצה אחורה עד העשרת, ואז השאר.'],
      explain: a + ' − ' + b + ' = ' + (a - b) };
  }
  return subBridge(r, { a: 52, b: 27 });
}

// ---------- 3. פירוק לעשרות ויחידות ----------
export function place(r, o) {
  o = o || {};
  const sub = o.op ? o.op === '-' : r() < 0.4;
  for (let k = 0; k < 400; k++) {
    const a = o.a !== undefined ? o.a : ri(r, 21, 89), b = o.b !== undefined ? o.b : ri(r, 11, 69);
    const aT = a - a % 10, aO = a % 10, bT = b - b % 10, bO = b % 10;
    if (!sub) {
      if (a + b > 100 || !aO || !bO) { if (o.a !== undefined) break; continue; }
      const tt = aT + bT, oo = aO + bO;
      return { type: 'steps', skill: 'place', tokens: [a, '+', b], answer: a + b, primary: 0,
        paths: [{ id: 'place', name: 'עשרות עם עשרות, יחידות עם יחידות', lines: [
          L([aT, '+', bT, '=', '?'], tt, 'מחברים את העשרות: ' + aT + ' ועוד ' + bT + '.'),
          L([aO, '+', bO, '=', '?'], oo, 'מחברים את היחידות.' + (oo >= 10 ? ' יצאה עוד עשרת שלמה!' : '')),
          L([tt, '+', oo, '=', '?'], a + b, 'מחברים את שני החלקים.')], visual: { kind: 'blocks', nums: [a, b], op: '+' } }],
        hints: ['פרקי כל מספר לעשרות ויחידות.', 'קודם העשרות יחד, אחר כך היחידות יחד.'], explain: a + ' + ' + b + ' = ' + (a + b) };
    }
    if (a <= b || aO < bO || !bO || !bT) { if (o.a !== undefined) break; continue; }
    return { type: 'steps', skill: 'place', tokens: [a, '-', b], answer: a - b, primary: 0,
      paths: [{ id: 'place', name: 'עשרות מעשרות, יחידות מיחידות', lines: [
        L([aT, '-', bT, '=', '?'], aT - bT, 'מורידים עשרות מעשרות.'),
        L([aO, '-', bO, '=', '?'], aO - bO, 'מורידים יחידות מיחידות.'),
        L([aT - bT, '+', aO - bO, '=', '?'], a - b, 'מחברים את מה שנשאר.')], visual: { kind: 'blocks', nums: [a, b], op: '-' } }],
      hints: ['פרקי את שני המספרים לעשרות ויחידות.', 'עשרות מעשרות, יחידות מיחידות.'], explain: a + ' − ' + b + ' = ' + (a - b) };
  }
  return sub ? place(r, { op: '-', a: 68, b: 25 }) : place(r, { op: '+', a: 46, b: 32 });
}

// ---------- 4. עוגנים 2/5/10 והכפלה ----------
function mulPaths(f, g) {
  // f – הגורם שעליו בונים את האסטרטגיה, g – הגורם השני. כל דרך בנויה על עוגן מוכר.
  const P = [], p = f * g;
  const arr = split => ({ kind: 'array', rows: f, cols: g, split: split });
  if (f === 2) P.push({ id: 'double', name: 'כפול – פעמיים', lines: [L([g, '+', g, '=', '?'], p, '2 פעמים ' + g + ' זה ' + g + ' ועוד ' + g + '.')], visual: arr(1) });
  if (f === 10) P.push({ id: 'ten', name: 'עוגן 10', lines: [L([g, '*', 10, '=', '?'], p, 'עשר קבוצות של ' + g + ': העשרות הן ' + g + '.')], visual: arr(0) });
  if (f === 5) P.push({ id: 'half10', name: 'חצי מ־10', lines: [L([10, '*', g, '=', '?'], 10 * g, 'מתחילים מ־10 פעמים ' + g + '.'), L([10 * g, '/', 2, '=', '?'], p, '5 זה חצי מ־10 – אז לוקחים חצי.')], visual: arr(5) });
  if (f === 3) P.push({ id: 'from2', name: 'מ־2 ועוד קבוצה', lines: [L([2, '*', g, '=', '?'], 2 * g, 'מתחילים מ־2 קבוצות – זה קל.'), L([2 * g, '+', g, '=', '?'], p, 'ומוסיפים עוד קבוצה אחת של ' + g + '.')], visual: arr(2) });
  if (f === 4) {
    P.push({ id: 'double', name: 'הכפלה', lines: [L([2, '*', g, '=', '?'], 2 * g, '4 זה פעמיים 2. קודם 2 קבוצות.'), L([2 * g, '+', 2 * g, '=', '?'], p, 'ועכשיו מכפילים: עוד פעם אותו דבר.')], visual: arr(2) });
    P.push({ id: 'from5', name: 'מ־5 פחות קבוצה', lines: [L([5, '*', g, '=', '?'], 5 * g, 'מתחילים מעוגן 5.'), L([5 * g, '-', g, '=', '?'], p, '4 זה קבוצה אחת פחות מ־5.')], visual: arr(5) });
  }
  if (f === 6) {
    P.push({ id: 'from5', name: 'מ־5 ועוד קבוצה', lines: [L([5, '*', g, '=', '?'], 5 * g, 'מתחילים מעוגן 5.'), L([5 * g, '+', g, '=', '?'], p, '6 זה עוד קבוצה אחת אחרי 5.')], visual: arr(5) });
    P.push({ id: 'double', name: 'הכפלה של 3', lines: [L([3, '*', g, '=', '?'], 3 * g, '6 זה פעמיים 3. קודם 3 קבוצות.'), L([3 * g, '+', 3 * g, '=', '?'], p, 'ומכפילים.')], visual: arr(3) });
  }
  if (f === 7) P.push({ id: 'from5', name: '5 ועוד 2', lines: [L([5, '*', g, '=', '?'], 5 * g, 'מפרקים את 7 ל־5 ועוד 2. קודם 5 קבוצות.'), L([2, '*', g, '=', '?'], 2 * g, 'עכשיו 2 קבוצות.'), L([5 * g, '+', 2 * g, '=', '?'], p, 'מחברים את שני החלקים.')], visual: arr(5) });
  if (f === 8) {
    P.push({ id: 'double', name: 'הכפלה של 4', lines: [L([4, '*', g, '=', '?'], 4 * g, '8 זה פעמיים 4. קודם 4 קבוצות.'), L([4 * g, '+', 4 * g, '=', '?'], p, 'ומכפילים.')], visual: arr(4) });
    P.push({ id: 'from10', name: 'מ־10 פחות 2 קבוצות', lines: [L([10, '*', g, '=', '?'], 10 * g, 'מתחילים מעוגן 10.'), L([2, '*', g, '=', '?'], 2 * g, '8 זה 2 קבוצות פחות מ־10.'), L([10 * g, '-', 2 * g, '=', '?'], p, 'מורידים את 2 הקבוצות.')], visual: arr(10) });
  }
  if (f === 9) P.push({ id: 'from10', name: 'מ־10 פחות קבוצה', lines: [L([10, '*', g, '=', '?'], 10 * g, 'מתחילים מעוגן 10.'), L([10 * g, '-', g, '=', '?'], p, '9 זה קבוצה אחת פחות מ־10.')], visual: arr(10) });
  return P;
}
const STRAT_F = [3, 4, 6, 7, 8, 9];
export function anchor(r, o) {
  o = o || {};
  let a = o.a, b = o.b;
  if (a === undefined) {
    const f = o.anchors ? pick(r, [2, 5, 10]) : pick(r, o.factors || STRAT_F), g = ri(r, o.anchors ? 2 : 3, 10);
    if (r() < 0.5) { a = f; b = g; } else { a = g; b = f; }
  }
  // הגורם "הקשה" הוא זה שבונים עליו אסטרטגיה; אם שניהם עוגנים – העוגן הגדול
  const score = n => (STRAT_F.indexOf(n) >= 0 ? 2 : n === 1 ? -1 : 1);
  let f = score(a) >= score(b) ? a : b, g = f === a ? b : a;
  if (score(a) === score(b) && score(a) === 2) { f = Math.max(a, b); g = Math.min(a, b); }
  let paths = mulPaths(f, g).concat(f !== g ? mulPaths(g, f) : []);
  if (!paths.length) paths = [{ id: 'groups', name: 'קבוצות', lines: [L([a, '*', b, '=', '?'], a * b, a + ' קבוצות של ' + b + '.')], visual: { kind: 'array', rows: a, cols: b, split: 0 } }];
  let prim = 0; if (o.strategy) { const i = paths.findIndex(p => p.id === o.strategy); if (i >= 0) prim = i; }
  return { type: 'steps', skill: o.anchors ? 'anchor' : 'double', tokens: [a, '*', b], answer: a * b, paths: paths, primary: prim, fact: factKey('*', a, b),
    hints: ['איזה עוגן קרוב? 2, 5 או 10 – ומשם מוסיפים או מורידים קבוצה.', 'הסתכלי על המערך: אפשר לחלק אותו לחלק שאת כבר יודעת ועוד חלק קטן.'],
    explain: a + ' × ' + b + ' = ' + a * b };
}

// ---------- 5. פירוק בכפל: עד 20 כפול חד־ספרתי ----------
export function splitMul(r, o) {
  o = o || {};
  for (let k = 0; k < 400; k++) {
    const n = o.n !== undefined ? o.n : ri(r, 11, 20), m = o.m !== undefined ? o.m : ri(r, 2, 9);
    if (n * m > 100) { if (o.n !== undefined) break; continue; }
    const e = n - 10, rev = o.n === undefined && r() < 0.3;
    const lines = [L([10, '*', m, '=', '?'], 10 * m, 'מפרקים את ' + n + ' ל־10 ועוד ' + e + '. קודם 10 פעמים ' + m + '.'),
      L([e, '*', m, '=', '?'], e * m, 'עכשיו ' + e + ' פעמים ' + m + ' – לא לשכוח לכפול גם את החלק הזה!'),
      L([10 * m, '+', e * m, '=', '?'], n * m, 'מחברים את שני החלקים.')];
    return { type: 'steps', skill: 'split', tokens: rev ? [m, '*', n] : [n, '*', m], answer: n * m, primary: 0, fact: factKey('*', e === 0 ? 10 : e, m),
      paths: [{ id: 'split', name: 'פירוק ל־10 ועוד', lines: lines, visual: { kind: 'array', rows: m, cols: n, split: 10, vertical: true } }],
      hints: ['פרקי את ' + n + ' ל־10 ועוד ' + e + ', וכפלי כל חלק ב־' + m + '.', 'שני החלקים צריכים להיות כפולים ב־' + m + ' – גם ה־10 וגם ה־' + e + '.'],
      explain: n + ' × ' + m + ' = 10 × ' + m + ' + ' + e + ' × ' + m + ' = ' + 10 * m + ' + ' + e * m + ' = ' + n * m };
  }
  return splitMul(r, { n: 17, m: 5 });
}

// ---------- 6. משפחות תרגילים: כפל וחילוק ----------
export function family(r, o) {
  o = o || {};
  const a = o.a !== undefined ? o.a : ri(r, 2, 10), b = o.b !== undefined ? o.b : ri(r, 2, 10), c = a * b;
  const kind = o.kind || (r() < 0.4 ? 'four' : 'div');
  const vis = { kind: 'array', rows: a, cols: b, split: 0 };
  if (kind === 'four') {
    const lines = [L([a, '*', b, '=', '?'], c, a + ' שורות של ' + b + '.')];
    if (a !== b) lines.push(L([b, '*', a, '=', '?'], c, 'מסובבים את המערך – אותה כמות!'));
    lines.push(L([c, '/', a, '=', '?'], b, 'מחלקים ' + c + ' ל־' + a + ' שורות – בכל שורה ' + b + '.'));
    if (a !== b) lines.push(L([c, '/', b, '=', '?'], a, 'ואם מחלקים ל־' + b + '?'));
    return { type: 'steps', skill: 'family', tokens: [a, '*', b], answer: c, family: [a, b, c], paths: [{ id: 'family', name: 'משפחת תרגילים', lines: lines, visual: vis }], primary: 0, fact: factKey('*', a, b),
      hints: ['שלושת המספרים ' + a + ', ' + b + ' ו־' + c + ' הם משפחה אחת.', 'כפל וחילוק הפוכים: אם ' + a + ' × ' + b + ' = ' + c + ', אז ' + c + ' : ' + a + ' = ' + b + '.'],
      explain: 'משפחה: {ltr:' + a + ' × ' + b + ' = ' + c + '} · {ltr:' + c + ' : ' + a + ' = ' + b + '}', title: 'השלימי את המשפחה' };
  }
  return { type: 'steps', skill: 'family', tokens: [c, '/', a], answer: b, paths: [{ id: 'bymul', name: 'חושבים בכפל', lines: [
    L([a, '*', '?', '=', c], b, 'חילוק הוא כפל הפוך: איזה מספר כפול ' + a + ' נותן ' + c + '?'),
    L([c, '/', a, '=', '?'], b, 'מצאנו – זו התשובה.')], visual: vis }], primary: 0, fact: factKey('/', c, a),
    hints: ['חשבי בכפל: ' + a + ' כפול כמה זה ' + c + '?', 'אפשר לספור בקפיצות של ' + a + ' עד ' + c + ' – כמה קפיצות?'],
    explain: '{ltr:' + c + ' : ' + a + ' = ' + b + '} כי {ltr:' + a + ' × ' + b + ' = ' + c + '}' };
}

// ---------- 7–8. סדר פעולות החשבון ----------
// תבניות: A מספר חופשי, M גורם בכפל (2–10). מחלק/מחולק מטופלים בבדיקה.
export const OPS2 = ['A+M*M', 'A-M*M', 'A+D/M', 'A-D/M', 'M*M+A', 'M*M-A', 'D/M+A', 'D/M-A', 'M*M/M', 'D/M*M', 'A-A+A'];
export const OPS3 = ['M*M+M*M', 'A+D/M-A', 'A-M*M+A', 'D/M+M*M', 'A-M*M/M', 'A-D/M/M', 'M*M-M*M', 'A+M*M-A', 'D/M-A+A', 'M*M+A-A'];
export function tokensOk(t) {
  // כל תוצאת ביניים בטווח, גורמי כפל עד 10, חילוק במשפחות לוח הכפל
  const s = solve(t); if (!s || s.value > 100) return false;
  for (const st of s.steps) {
    const x = st.tokens[st.at - 1], op = st.tokens[st.at], y = st.tokens[st.at + 1];
    if (op === '*' && (x > 10 || y > 10 || x < 1 || y < 1)) return false;
    if (op === '/' && (y < 2 || y > 10 || x / y > 10 || x / y < 1)) return false;
    if (st.result > 100) return false;
  }
  return t.every(v => typeof v !== 'number' || (v >= 1 && v <= 100));
}
/** יש פעולה שאם מתחילים בה – זו טעות סדר (משנה את התוצאה או את כללי הכיתה). */
export function hasTrap(t) { const c = conventionalOp(t); for (let i = 1; i < t.length; i += 2) if (i !== c && judgeChoice(t, i) === 'order') return true; return false; }
/** תוצאה לפי "סדר ההופעה" (משמאל לימין בלי כללים) – משמש לבדוק שהסדר באמת משנה. */
export function naive(t) { let v = t[0]; for (let i = 1; i < t.length; i += 2) { v = calc(v, t[i], t[i + 1]); if (v === null) return null; } return v; }
function fromPattern(r, pat) {
  const t = [];
  for (let i = 0; i < pat.length; i++) {
    const c = pat[i];
    if (c === '+' || c === '-' || c === '*' || c === '/') { t.push(c); continue; }
    if (c === 'M') t.push(ri(r, 2, 10));
    else if (c === 'D') t.push(0); // ימולא אחרי המחלק
    else t.push(ri(r, 2, 60));
  }
  for (let i = 0; i < t.length; i++) if (t[i] === 0) t[i] = t[i + 2] * ri(r, 2, 10); // מחולק = מנה × מחלק
  return t;
}
export function ops(r, o) {
  o = o || {};
  const pats = o.patterns || (o.three ? OPS3 : OPS2);
  for (let k = 0; k < 4000; k++) {
    const t = o.tokens ? o.tokens.slice() : fromPattern(r, pick(r, pats));
    if (!o.tokens) {
      if (!tokensOk(t)) continue;
      if (!hasTrap(t)) continue; // חייבת להיות בחירה שגויה שמשנה את התוצאה – אחרת אין מה ללמוד
      // לא יותר מדי "קל": בתבניות חיבור/חיסור – לפחות מספר דו־ספרתי אחד
      if (t.filter(x => typeof x === 'number' && x >= 10).length === 0) continue;
    }
    const s = solve(t);
    return { type: 'ops', skill: o.three ? 'ops3' : 'ops2', tokens: t, answer: s.value,
      hints: ['קודם כפל וחילוק, משמאל לימין. אחר כך חיבור וחיסור, משמאל לימין.', 'סמני בקשת את הפעולה שעושים קודם, וחשבי רק אותה.'],
      explain: s.steps.map(x => show(x.tokens)).concat([String(s.value)]).join(' = ') };
  }
  return ops(r, { tokens: o.three ? [5, '*', 3, '+', 6, '*', 4] : [5, '+', 6, '*', 2], three: o.three });
}

// ---------- 9. שוק: קופסאות ומטבעות ----------
export const COINS = [1, 2, 5, 10];
function sceneNums(sc) {
  const n = {};
  if (sc.kind === 'coins') sc.coins.forEach(c => { n[c.v] = 1; n[c.c] = 1; });
  else { n[sc.boxes] = 1; n[sc.size] = 1; if (sc.singles) n[sc.singles] = 1; if (sc.part) { n[sc.part] = 1; n[sc.size - sc.part] = 1; n[sc.boxes + 1] = 1; } }
  return Object.keys(n).map(Number);
}
export function sceneTotal(sc) {
  if (sc.kind === 'coins') return sc.coins.reduce((s, c) => s + c.v * c.c, 0);
  return sc.boxes * sc.size + (sc.singles || 0) + (sc.part || 0);
}
export function sceneExpr(sc) {
  if (sc.kind === 'coins') return sc.coins.reduce((t, c, i) => t.concat(i ? ['+'] : [], [c.v, '*', c.c]), []);
  const t = [sc.boxes, '*', sc.size];
  if (sc.singles) return sc.singlesFirst ? [sc.singles, '+'].concat(t) : t.concat(['+', sc.singles]);
  if (sc.part) return t.concat(['+', sc.part]);
  return t;
}
function makeScene(r, o) {
  for (let k = 0; k < 400; k++) {
    let sc;
    if (o.scene === 'coins' || (!o.scene && r() < 0.5)) {
      const pool = o.ten ? [10, 5, 2, 1] : [5, 2, 1];
      const types = shuffle(pool, r).slice(0, o.ten ? ri(r, 2, 3) : (r() < 0.75 ? 2 : 3)).sort((a, b) => b - a);
      if (o.ten && types.indexOf(10) < 0) continue;
      sc = { kind: 'coins', coins: types.map(v => ({ v: v, c: ri(r, 1, v === 10 ? 4 : 7) })) };
    } else {
      const size = ri(r, 2, 10), boxes = ri(r, 2, 6), part = r() < 0.35;
      sc = part ? { kind: 'boxes', item: pick(r, ['egg', 'bottle', 'ball']), boxes: boxes, size: size, part: ri(r, 1, size - 1) }
        : { kind: 'boxes', item: pick(r, ['egg', 'bottle', 'ball']), boxes: boxes, size: size, singles: ri(r, 1, 9), singlesFirst: r() < 0.4 };
      if (size < 3 && part) continue;
    }
    const tot = sceneTotal(sc);
    if (tot > 100 || tot < 6) continue;
    if (sc.kind === 'coins' && sc.coins.some(c => c.c === 1) && r() < 0.6) continue;
    return sc;
  }
  return { kind: 'coins', coins: [{ v: 5, c: 3 }, { v: 2, c: 5 }] };
}
export function market(r, o) {
  o = o || {};
  const sc = o.sceneData || makeScene(r, o);
  const total = sceneTotal(sc);
  const ex = sceneExpr(sc);
  const word = sc.kind === 'coins' ? 'כמה כסף יש כאן?' : 'כמה פריטים יש כאן?';
  if (o.kind === 'pick') {
    const wrong = [];
    const alt = s => JSON.parse(JSON.stringify(s));
    if (sc.kind === 'coins') {
      let a = alt(sc); a.coins[0].c = a.coins[0].c + 1; wrong.push(a);
      a = alt(sc); a.coins = a.coins.map(c => ({ v: c.v, c: c.c })); const t = a.coins[0].c; a.coins[0].c = a.coins[a.coins.length - 1].c; a.coins[a.coins.length - 1].c = t; if (sceneTotal(a) !== total) wrong.push(a);
      a = alt(sc); a.coins[a.coins.length - 1].c = Math.max(1, a.coins[a.coins.length - 1].c - 1) === a.coins[a.coins.length - 1].c ? a.coins[a.coins.length - 1].c + 2 : a.coins[a.coins.length - 1].c - 1; wrong.push(a);
    } else {
      let a = alt(sc); a.boxes = a.boxes + 1; wrong.push(a);
      a = alt(sc); if (a.singles) a.singles = a.singles + (a.singles > 2 ? -1 : 2); else a.part = a.part + (a.part < a.size - 1 ? 1 : -1); wrong.push(a);
      a = alt(sc); a.size = a.size + (a.size < 10 ? 1 : -1); wrong.push(a);
    }
    const opts = [sc].concat(wrong.filter(w => sceneTotal(w) !== total && sceneTotal(w) <= 100)).slice(0, 3);
    return { type: 'pickpic', skill: 'market', tokens: ex, answer: 0, options: opts,
      hints: ['קראי את התרגיל: הכפל מספר כמה קבוצות וכמה בכל קבוצה.', 'ספרי בכל תמונה: כמה קבוצות, כמה בכל אחת, וכמה בודדים.'],
      explain: show(ex) + ' = ' + total };
  }
  return { type: 'build', skill: o.ten ? 'market10' : 'market', scene: sc, total: total, nums: sceneNums(sc), model: ex, question: word,
    hints: [sc.kind === 'coins' ? 'לכל סוג מטבע: ערך המטבע × כמה מטבעות. ואז מחברים.' : 'כמה קופסאות? כמה בכל קופסה? ומה עוד יש בנפרד?', 'למשל: ' + show(ex) + '. אפשר גם בסדר אחר – העיקר שהתרגיל מתאר את התמונה.'],
    explain: show(ex) + ' = ' + total };
}
/** בדיקת תרגיל שהילדה בנתה לתמונה: תקין אם יש בו פעולה, כל המספרים מהתמונה, והערך נכון. */
export function checkBuilt(t, item) {
  if (!t || t.length < 3) return 'short';
  const v = valueOf(t);
  for (let i = 0; i < t.length; i += 2) if (item.nums.indexOf(t[i]) < 0) return 'nums';
  if (v === null || v !== item.total) return 'value';
  const s = solve(t); if (!s) return 'value';
  return 'ok';
}

// ---------- 10. בלשים: ג׳רלד טעה ----------
export const MISTAKES = {
  appear: 'פתר לפי סדר ההופעה – בלי להתחיל בכפל ובחילוק',
  addsub: 'חיבר לפני שחיסר – אבל חיבור וחיסור עושים משמאל לימין',
  muldiv: 'כפל לפני שחילק – אבל כפל וחילוק עושים משמאל לימין',
  drop: 'שכח מספר ופעולה בדרך',
  round: 'עיגל, אבל תיקן לכיוון הלא נכון',
  partial: 'פירק את המספר, אבל כפל רק חלק אחד'
};
function chainLines(t, firstWrongAt) {
  // שורות ג׳רלד: ביצוע פעולה בכל פעם. firstWrongAt – אינדקס הפעולה ה"שגויה" בשורה הראשונה
  const lines = [t]; let cur = t.slice(), k = 0;
  while (cur.length > 1) {
    const i = k === 0 && firstWrongAt ? firstWrongAt : (cur.findIndex((x, j) => j % 2 === 1 && isMul(x)) > 0 ? cur.findIndex((x, j) => j % 2 === 1 && isMul(x)) : 1);
    const r = calc(cur[i - 1], cur[i], cur[i + 1]); if (r === null) return null;
    cur = cur.slice(0, i - 1).concat([r], cur.slice(i + 2)); lines.push(cur); k++;
  }
  return lines;
}
export function detective(r, o) {
  o = o || {};
  const type = o.mistake || pick(r, Object.keys(MISTAKES));
  for (let k = 0; k < 4000; k++) {
    let base, lines, bad, answer;
    if (type === 'appear' || type === 'addsub' || type === 'muldiv') {
      const pat = type === 'appear' ? pick(r, ['A+M*M', 'A-M*M', 'A+D/M', 'A-D/M']) : type === 'addsub' ? 'A-A+A' : 'D/M*M';
      base = fromPattern(r, pat); if (!tokensOk(base)) continue;
      if (type === 'appear') { lines = [base]; let cur = base, ok = true; for (let i = 1; cur.length > 1;) { const v = calc(cur[0], cur[1], cur[2]); if (v === null || v > 100) { ok = false; break; } cur = [v].concat(cur.slice(3)); lines.push(cur); } if (!ok) continue; }
      else lines = chainLines(base, 3);
      if (!lines || lines.some(l => l.some(x => typeof x === 'number' && x > 100))) continue;
      if (lines.slice(1).some(l => l[0] === 0) || base[0] === base[2]) continue; // בלי 0 מוזר בדרך (כמו 40 − 40)
      answer = solve(base).value; if (lines[lines.length - 1][0] === answer) continue;
      bad = 1;
      if (type === 'addsub' && base[1] !== '-') continue;
    } else if (type === 'drop') {
      base = fromPattern(r, pick(r, ['A+D/M-A', 'A-M*M+A', 'M*M+A-A'])); if (!tokensOk(base)) continue;
      const s = solve(base); const first = s.steps[0];
      const l1 = applyDrop(first.tokens, first.at); if (!l1) continue;
      lines = [base, l1]; let cur = l1;
      while (cur.length > 1) { const i = cur.findIndex((x, j) => j % 2 === 1 && isMul(x)) > 0 ? cur.findIndex((x, j) => j % 2 === 1 && isMul(x)) : 1; const v = calc(cur[i - 1], cur[i], cur[i + 1]); if (v === null) { cur = null; break; } cur = cur.slice(0, i - 1).concat([v], cur.slice(i + 2)); lines.push(cur); }
      if (!cur) continue;
      answer = s.value; bad = 1; if (lines[lines.length - 1][0] === answer) continue;
    } else if (type === 'round') {
      const a = ri(r, 21, 69), b = ri(r, 1, 3) === 1 ? ri(r, 1, 6) * 10 + 9 : ri(r, 1, 6) * 10 + 8, R = Math.ceil(b / 10) * 10, d = R - b;
      if (a + R + d > 100) continue;
      base = [a, '+', b]; answer = a + b;
      lines = [base, [a, '+', R, '=', a + R], [a + R, '+', d, '=', a + R + d]]; bad = 2;
    } else {
      const n = ri(r, 12, 19), m = ri(r, 3, 9); if (n * m > 100) continue;
      base = [n, '*', m]; answer = n * m;
      lines = [base, [n, '*', m, '=', 10, '*', m, '+', n - 10], [10 * m, '+', n - 10, '=', 10 * m + n - 10]]; bad = 1;
    }
    const others = shuffle(Object.keys(MISTAKES).filter(x => x !== type && !(type === 'appear' && x === 'drop')), r).slice(0, 2);
    const reasons = shuffle([{ id: type, text: MISTAKES[type], ok: true }].concat(others.map(x => ({ id: x, text: MISTAKES[x], ok: false }))), r);
    return { type: 'detective', skill: 'detective', mistake: type, tokens: base, lines: lines, bad: bad, reasons: reasons, answer: answer,
      hints: ['בדקי כל שורה: האם ג׳רלד בחר נכון מה לעשות קודם? האם החישוב נכון?', type === 'round' || type === 'partial' ? 'בדקי את הפירוק או העיגול – מה קרה למספר שהוספנו או פירקנו?' : 'זכרי: קודם כפל וחילוק משמאל לימין, ואז חיבור וחיסור משמאל לימין.'],
      explain: type === 'round' ? 'הוספנו ' + (lines[1][2] - base[2]) + ' יותר מדי, אז צריך להוריד: {ltr:' + lines[1][4] + ' − ' + (lines[1][2] - base[2]) + ' = ' + answer + '}'
        : type === 'partial' ? '{ltr:' + base[0] + ' × ' + base[2] + ' = 10 × ' + base[2] + ' + ' + (base[0] - 10) + ' × ' + base[2] + ' = ' + answer + '}'
        : 'הפתרון הנכון: {ltr:' + solve(base).steps.map(x => show(x.tokens)).concat([String(answer)]).join(' = ') + '}' };
  }
  return detective(r, { mistake: 'appear' });
}
function applyDrop(t, at) {
  // מבצע נכון את הפעולה הראשונה, אבל "מאבד" את הפעולה והמספר האחרונים
  const r = calc(t[at - 1], t[at], t[at + 1]); if (r === null) return null;
  const nt = t.slice(0, at - 1).concat([r], t.slice(at + 2));
  if (nt.length < 3) return null;
  return nt.slice(0, nt.length - 2);
}

// ---------- עובדה בודדת (חזרה אחרי טעות חישוב) ----------
export function factKey(op, a, b) {
  if (op === '*') return 'mul:' + Math.min(a, b) + 'x' + Math.max(a, b);
  if (op === '/') return 'div:' + a + '/' + b;
  if (op === '+') return 'add:' + a + '+' + b;
  return 'sub:' + a + '-' + b;
}
export function fact(r, o) {
  const a = o.a, b = o.b;
  if (o.op === '*') return anchor(r, { a: a, b: b });
  if (o.op === '/') return family(r, { a: b, b: a / b, kind: 'div' });
  if (o.op === '+') { const it = (a % 10) + (b % 10) > 10 ? addBridge(r, { a: a, b: b }) : place(r, { op: '+', a: a, b: b }); return it; }
  const it = (a % 10) < (b % 10) ? subBridge(r, { a: a, b: b }) : place(r, { op: '-', a: a, b: b }); return it;
}

export const GENS = {
  addBridge: addBridge, subBridge: subBridge, place: place, anchor: anchor, splitMul: splitMul, family: family,
  ops: ops, market: market, detective: detective, fact: fact
};
/** יוצר שאלה מתוך "מפרט" בקובץ התוכן: { gen:'ops', opts:{three:true} } */
export function generate(spec, r) {
  const g = GENS[spec.gen]; if (!g) throw new Error('מחולל לא מוכר: ' + spec.gen);
  const it = g(r || Math.random, Object.assign({}, spec.opts || {}));
  it.id = spec.id; it.gen = spec.gen;
  return it;
}
