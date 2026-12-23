// gen.test.mjs — בדיקות תכונה למחוללים: אלפי שאלות אקראיות, כל אחת נבדקת מול הכללים.
// הרצה: node tests/gen.test.mjs
import { rng, GENS, generate, tokensOk, hasTrap, checkBuilt, sceneTotal, sceneExpr, MISTAKES } from '../js/core/gen.js';
import { solve, valueOf, judgeChoice, conventionalOp, applyAt } from '../js/core/expr.js';

let pass = 0, fail = 0; const fails = [];
function ok(c, msg, data) { if (c) pass++; else { fail++; if (fails.length < 25) fails.push(msg + ' ' + JSON.stringify(data || '')); } }
const nums = t => t.filter(x => typeof x === 'number');
const inRange = t => nums(t).every(v => Number.isInteger(v) && v >= 0 && v <= 100);

function lineOk(l) {
  const t = l.t.map(x => (x === '?' ? l.a : x)); const e = t.indexOf('=');
  if (e < 0) return false;
  const L = valueOf(t.slice(0, e)), R = valueOf(t.slice(e + 1));
  return L !== null && L === R && inRange(t) && Number.isInteger(l.a) && t.slice(e + 1).indexOf('=') < 0;
}
function checkMulDiv(t) { // כפל עד 10×10 (חוץ מתחנת הפירוק), חילוק במשפחות
  for (let i = 1; i < t.length; i += 2) {
    if (t[i] === '/' && typeof t[i + 1] === 'number' && (t[i + 1] < 1 || t[i + 1] > 10)) return false;
  }
  return true;
}
function steps(it, tag) {
  ok(it.paths && it.paths.length >= 1, tag + ': אין דרכים', it);
  ok(valueOf(it.tokens) === it.answer, tag + ': תשובה לא תואמת לתרגיל', it.tokens);
  ok(inRange(it.tokens) && inRange([it.answer]), tag + ': מחוץ לטווח', it.tokens);
  it.paths.forEach(p => {
    ok(p.lines.length >= 1, tag + ': דרך ריקה');
    p.lines.forEach(l => ok(lineOk(l), tag + '/' + p.id + ': שורה שגויה', l));
    p.lines.forEach(l => ok(checkMulDiv(l.t), tag + ': חילוק מחוץ למשפחות', l.t));
    const last = p.lines[p.lines.length - 1];
    ok(last.a === it.answer || (it.family && it.family.indexOf(last.a) >= 0), tag + '/' + p.id + ': השורה האחרונה לא מגיעה לתשובה', { last: last, ans: it.answer });
    if (p.visual && p.visual.kind === 'line') { const end = p.visual.jumps.reduce((s, j) => s + j, p.visual.start); ok(end === it.answer, tag + ': קו המספרים לא מגיע לתשובה', p.visual); }
  });
}

const N = 3000;
for (let seed = 1; seed <= N; seed++) {
  const r = rng(seed);
  // 1–2 חיבור/חיסור
  let it = GENS.addBridge(r, {}); steps(it, 'add'); ok((it.tokens[0] % 10) + (it.tokens[2] % 10) > 10, 'add: אין חציית עשרת', it.tokens);
  it = GENS.addBridge(r, { strategy: 'round' }); steps(it, 'add-round'); ok(it.paths[it.primary].id === 'round', 'add-round: הדרך הראשית לא עיגול', it.tokens);
  it = GENS.subBridge(r, {}); steps(it, 'sub'); ok((it.tokens[0] % 10) < (it.tokens[2] % 10), 'sub: אין פריטה', it.tokens);
  it = GENS.subBridge(r, { strategy: 'round' }); steps(it, 'sub-round');
  it = GENS.place(r, {}); steps(it, 'place');
  // 4–6 כפל וחילוק
  it = GENS.anchor(r, {}); steps(it, 'anchor'); ok(it.tokens[0] <= 10 && it.tokens[2] <= 10, 'anchor: מעבר ל־10×10', it.tokens);
  it = GENS.anchor(r, { anchors: true }); steps(it, 'anchor-2510');
  it = GENS.splitMul(r, {}); steps(it, 'split'); ok(Math.max(it.tokens[0], it.tokens[2]) >= 11 && Math.min(it.tokens[0], it.tokens[2]) <= 9, 'split: לא 11–20 × חד־ספרתי', it.tokens);
  it = GENS.family(r, {}); steps(it, 'family');
  if (it.tokens[1] === '/') ok(it.tokens[2] >= 2 && it.tokens[2] <= 10 && it.answer <= 10 && it.tokens[0] % it.tokens[2] === 0, 'family: חילוק לא במשפחה', it.tokens);
  // 7–8 סדר פעולות
  [false, true].forEach(three => {
    const o = GENS.ops(r, { three: three });
    const s = solve(o.tokens);
    ok(s && s.value === o.answer, 'ops: אין פתרון', o.tokens);
    ok(tokensOk(o.tokens), 'ops: חורג מהכללים', o.tokens);
    ok(hasTrap(o.tokens), 'ops: אין מלכודת סדר', o.tokens);
    ok(nums(o.tokens).length === (three ? 4 : 3), 'ops: מספר פעולות', o.tokens);
    ok(o.tokens.indexOf('(') < 0, 'ops: סוגריים');
    s.steps.forEach(st => ok(inRange(st.tokens) && st.result <= 100, 'ops: תוצאת ביניים מחוץ לטווח', st));
    // כל בחירה "חלופית" שמותרת – באמת לא משנה את התוצאה
    for (let i = 1; i < o.tokens.length; i += 2) if (judgeChoice(o.tokens, i) === 'alt') { const n = applyAt(o.tokens, i); ok(n && valueOf(n) === o.answer, 'ops: חלופה שגויה', { t: o.tokens, i: i }); }
  });
  // 9 שוק
  ['build', 'pick'].forEach(kind => {
    const m = GENS.market(r, { kind: kind === 'pick' ? 'pick' : undefined, ten: seed % 3 === 0 });
    if (m.type === 'build') {
      ok(m.total === sceneTotal(m.scene) && m.total <= 100 && m.total > 0, 'market: סכום', m.scene);
      ok(checkBuilt(sceneExpr(m.scene), m) === 'ok', 'market: התרגיל הלדוגמה לא מתקבל', m.scene);
      ok(checkBuilt([m.total], m) !== 'ok', 'market: מספר בודד התקבל', m.scene);
      if (m.scene.kind === 'coins') ok(m.scene.coins.every(c => [1, 2, 5, 10].indexOf(c.v) >= 0), 'market: מטבע לא מוכר', m.scene);
      if (seed % 3 !== 0 && m.scene.kind === 'coins') ok(m.scene.coins.every(c => c.v !== 10), 'market: מטבע 10 בלי הרחבה', m.scene);
    } else {
      ok(m.options.length >= 2, 'pick: מעט אפשרויות', m);
      ok(valueOf(m.tokens) === sceneTotal(m.options[0]), 'pick: התשובה לא מתאימה לתמונה', m);
      const tots = m.options.map(sceneTotal); ok(tots.slice(1).every(t => t !== tots[0]), 'pick: מסיח עם אותו סכום', m.options);
    }
  });
  // 10 בלשים
  Object.keys(MISTAKES).forEach(type => {
    const d = GENS.detective(r, { mistake: type });
    ok(d.mistake === type, 'det: סוג', type);
    ok(valueOf(d.tokens) === d.answer, 'det: תשובה', d.tokens);
    ok(d.lines.every(inRange), 'det: מחוץ לטווח', d.lines);
    const last = d.lines[d.lines.length - 1]; const shown = last[last.length - 1];
    ok(shown !== d.answer, 'det: הפתרון של ג׳רלד יצא נכון', d);
    ok(d.bad >= 1 && d.bad < d.lines.length, 'det: שורה שגויה', d);
    ok(d.reasons.filter(x => x.ok).length === 1 && d.reasons.length === 3, 'det: סיבות', d.reasons);
  });
}
// עובדות לחזרה
for (let a = 2; a <= 10; a++) for (let b = 2; b <= 10; b++) {
  const it = generate({ gen: 'fact', opts: { op: '*', a: a, b: b } }, rng(a * 11 + b)); steps(it, 'fact*');
  const d = generate({ gen: 'fact', opts: { op: '/', a: a * b, b: a } }, rng(a + b)); steps(d, 'fact/'); ok(d.answer === b, 'fact/: תשובה', d.tokens);
}
[[38, 27], [46, 32], [19, 15], [52, 27], [72, 8]].forEach(p => { steps(generate({ gen: 'fact', opts: { op: '+', a: p[0], b: p[1] } }, rng(1)), 'fact+'); if (p[0] > p[1]) steps(generate({ gen: 'fact', opts: { op: '-', a: p[0], b: p[1] } }, rng(1)), 'fact-'); });

// תרגילי הספר עצמם – עוברים את הבדיקות ומתנהגים כמצופה
const BOOK2 = [[19, '-', 15, '/', 3, 14], [24, '/', 6, '+', 20, 24], [14, '+', 4, '*', 5, 34], [6, '*', 6, '/', 9, 4], [72, '/', 8, '+', 45, 54], [86, '-', 6, '*', 2, 74], [99, '-', 7, '*', 5, 64], [40, '+', 28, '/', 7, 44]];
BOOK2.forEach(b => { const t = b.slice(0, 5); ok(solve(t).value === b[5], 'book p1', b); ok(tokensOk(t), 'book p1 rules', b); });
const sorted = BOOK2.map(b => b[5]).sort((a, b) => a - b); ok(sorted.every((v, i) => i === 0 || v - sorted[i - 1] === 10), 'book: סדרה בהפרשים שווים', sorted);
const BOOK3 = [[5, '*', 3, '+', 6, '*', 4, 39], [43, '+', 28, '/', 4, '-', 30, 20], [37, '-', 2, '*', 8, '+', 4, 25], [27, '/', 3, '+', 7, '*', 6, 51], [70, '-', 6, '*', 2, '/', 3, 66], [15, '-', 36, '/', 9, '/', 4, 14], [42, '+', 14, '/', 7, '-', 2, 42], [9, '*', 5, '-', 6, '*', 7, 3]];
BOOK3.forEach(b => { const t = b.slice(0, 7); ok(solve(t).value === b[7], 'book p3', b); ok(tokensOk(t), 'book p3 rules', b); });
// בחירות מוכרות: 5×3+6×4 – אפשר להתחיל מ־6×4; 37−16+4 – חיבור קודם זו טעות; 42+2−2 – מימין לשמאל זו דרך תקינה
ok(judgeChoice([5, '*', 3, '+', 6, '*', 4], 5) === 'alt', 'alt 6×4');
ok(judgeChoice([5, '*', 3, '+', 6, '*', 4], 3) === 'order', 'order + first');
ok(judgeChoice([37, '-', 16, '+', 4], 3) === 'order', 'order: חיבור לפני חיסור');
ok(judgeChoice([42, '+', 2, '-', 2], 3) === 'alt', 'alt: 42+(2−2)');
ok(judgeChoice([6, '*', 6, '/', 9], 3) === 'order', 'order: 6:9 לא שלם');
ok(judgeChoice([24, '/', 2, '*', 3], 3) === 'order', 'order: כפל לפני חילוק');
ok(judgeChoice([4, '*', 6, '/', 2], 3) === 'alt', 'alt: 4×(6:2)');
ok(conventionalOp([43, '+', 28, '/', 4, '-', 30]) === 3, 'conv');
// תרגילי מטבעות ובקבוקים מהספר
[[{ kind: 'coins', coins: [{ v: 5, c: 3 }, { v: 2, c: 5 }] }, 25], [{ kind: 'coins', coins: [{ v: 5, c: 5 }, { v: 1, c: 6 }] }, 31], [{ kind: 'coins', coins: [{ v: 5, c: 4 }, { v: 2, c: 4 }] }, 28], [{ kind: 'coins', coins: [{ v: 2, c: 7 }, { v: 1, c: 3 }, { v: 5, c: 1 }] }, 22],
 [{ kind: 'boxes', item: 'bottle', boxes: 2, size: 6, singles: 5, singlesFirst: true }, 17], [{ kind: 'boxes', item: 'bottle', boxes: 6, size: 7, singles: 3 }, 45], [{ kind: 'boxes', item: 'bottle', boxes: 6, size: 8, singles: 2, singlesFirst: true }, 50], [{ kind: 'boxes', item: 'bottle', boxes: 4, size: 8, singles: 6 }, 38]]
  .forEach(x => { const m = GENS.market(rng(3), { sceneData: x[0] }); ok(m.total === x[1], 'book market', x); ok(checkBuilt(sceneExpr(x[0]), m) === 'ok', 'book market expr', x); });
// דרכים חלופיות בבנייה: 3×5+5×2 גם מתקבל, 5+5+5+2+2+2+2+2 גם, 25 לבד לא
const m0 = GENS.market(rng(3), { sceneData: { kind: 'coins', coins: [{ v: 5, c: 3 }, { v: 2, c: 5 }] } });
ok(checkBuilt([3, '*', 5, '+', 5, '*', 2], m0) === 'ok', 'build swap');
ok(checkBuilt([5, '+', 5, '+', 5, '+', 2, '+', 2, '+', 2, '+', 2, '+', 2], m0) === 'ok', 'build repeated add');
ok(checkBuilt([25], m0) === 'short', 'build number only');
ok(checkBuilt([5, '+', 3, '*', 2, '*', 5], m0) === 'value', 'build wrong value');
// דטרמיניזם: אותו seed → אותה שאלה
ok(JSON.stringify(GENS.ops(rng(42), { three: true })) === JSON.stringify(GENS.ops(rng(42), { three: true })), 'seed');

console.log('gen tests: ' + pass + ' pass, ' + fail + ' fail');
fails.forEach(f => console.log('  ✗ ' + f));
process.exit(fail ? 1 : 0);
