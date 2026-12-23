// ops.js — סדר פעולות החשבון עם קשת: בוחרים פעולה → מחשבים → מחליפים בתוצאה → ממשיכים. כל השורות נשארות גלויות.
// מבחינים בין טעות סדר (orderErrs) לטעות חישוב (calcErrs).
// "לא כל שינוי בסדר של פעולות בלתי תלויות הוא טעות": בחירה שלא משנה את התוצאה מתקבלת (alt), עם הערה עדינה על המוסכמה בכיתה.
// רמות: learn – ג׳רלד מסמן את הפעולה ומסביר למה, הילדה מחשבת · guided – כפל/חילוק מודגשים · solo – אפשר לכתוב ישר את התשובה הסופית.
import { h, clear, shake } from '../ui/dom.js';
import { numpad, tok } from '../ui/mathui.js';
import { conventionalOp, judgeChoice, applyAt, isMul, calc, SHOW } from '../core/expr.js';
import { factKey, anchor } from '../core/gen.js';

const OPN = { '+': 'חיבור', '-': 'חיסור', '*': 'כפל', '/': 'חילוק' };
const ltr = t => '{ltr:' + t + '}';

export function whyFirst(t, i) {
  const muls = t.filter((x, k) => k % 2 === 1 && isMul(x)).length;
  if (isMul(t[i])) return muls > 1 ? 'יש כאן כמה פעולות של כפל וחילוק – מתחילים בהן, משמאל לימין.' : 'יש כאן ' + OPN[t[i]] + ' – מתחילים בכפל ובחילוק.';
  return t.length > 3 ? 'נשארו רק חיבור וחיסור – עושים אותם משמאל לימין.' : 'נשארה פעולה אחת.';
}
export function orderHint(t, i) {
  const hasMul = t.some((x, k) => k % 2 === 1 && isMul(x));
  if (!isMul(t[i]) && hasMul) return 'רגע! יש כאן כפל או חילוק – מתחילים בהם, ורק אחר כך חיבור וחיסור.';
  if (isMul(t[i])) return 'כפל וחילוק עושים משמאל לימין – לא "קודם כפל כי הוא כפל". מה בא קודם משמאל?';
  return 'חיבור וחיסור עושים משמאל לימין. איזו פעולה באה קודם משמאל?';
}
export function factHint(a, op, b) {
  if (op === '*') {
    const it = anchor(Math.random, { a: a, b: b }); const p = it.paths[it.primary || 0];
    return 'נסי ' + p.name + ': ' + ltr(p.lines.map(l => l.t.map(x => (x === '?' ? '▢' : SHOW[x] || x)).join(' ')).join(' ,  '));
  }
  if (op === '/') return 'חשבי בכפל: ' + ltr(b + ' × ▢ = ' + a) + '. איזה מספר חסר?';
  if (op === '+') { const c = 10 - (a % 10); return a % 10 && (a % 10) + (b % 10) > 10 ? 'השלימי קודם לעשרת: ' + ltr(a + ' + ' + c + ' = ' + (a + c)) + ', ואז עוד ' + (b - c) + '.' : 'חברי עשרות עם עשרות ויחידות עם יחידות.'; }
  return (a % 10) < (b % 10) ? 'רדי קודם עד העשרת: ' + ltr(a + ' − ' + (a % 10) + ' = ' + (a - a % 10)) + ', ואז השאר.' : 'הורידי עשרות מעשרות ויחידות מיחידות.';
}

export default {
  type: 'ops',
  kindLabel: 'סדר פעולות החשבון',
  init(item) {
    return { mode: item.level || 'guided', lines: [item.tokens.slice()], picks: [], pick: null, wrongs: 0, orderErrs: 0, calcErrs: 0, lineOrder: 0, opWrongs: 0,
      alt: 0, revealed: false, solved: false, steps: (item.level || 'guided') !== 'solo', facts: [], follow: null };
  },
  render(root, item, st, api) {
    const box = h('div', { class: 'ops-act' }); root.appendChild(box);
    draw();
    function cur() { return st.lines[st.lines.length - 1]; }
    function draw() {
      clear(box);
      const list = h('div', { class: 'op-lines', dir: 'ltr' });
      st.lines.forEach((t, k) => {
        const last = k === st.lines.length - 1;
        const row = h('div', { class: 'op-line' + (last && !st.solved ? ' now' : ' done') }, k ? h('span', { class: 'tk op eq', text: '=' }) : null);
        const at = last ? st.pick : st.picks[k];
        for (let i = 0; i < t.length; i++) {
          if (at !== null && at !== undefined && i === at - 1) {
            const arc = h('span', { class: 'arc' + (last ? ' now' : '') }, tok(t[i]), tok(t[i + 1]), tok(t[i + 2]));
            row.appendChild(arc); i += 2; continue;
          }
          if (i % 2 === 1 && last && !st.solved && st.steps && st.pick === null) {
            const op = t[i], ix = i;
            const prio = st.mode !== 'solo' && isMul(op);
            const glow = st.mode === 'learn' || st.lineOrder >= 2 ? ix === conventionalOp(t) : false;
            row.appendChild(h('button', { class: 'tk op opbtn' + (prio ? ' prio' : '') + (glow ? ' glow' : ''), type: 'button', 'aria-label': OPN[op] + ' – לבחור', text: SHOW[op],
              onclick: () => choose(ix) }));
          } else row.appendChild(tok(t[i]));
        }
        list.appendChild(row);
      });
      box.appendChild(list);
      if (st.solved) return;
      if (!st.steps) return drawDirect();
      if (st.pick === null) {
        box.appendChild(h('p', { class: 'how', text: st.lines.length === 1 ? 'לחצי על הפעולה שעושים קודם. היא תסומן בקשת.' : 'איזו פעולה עכשיו?' }));
        if (st.mode === 'learn') { const i = conventionalOp(cur()); setTimeout(() => { if (box.isConnected && st.pick === null) choose(i, true); }, 450); }
        return;
      }
      const t = cur(), a = t[st.pick - 1], op = t[st.pick], b = t[st.pick + 1];
      const out = h('span', { class: 'slot now', dir: 'ltr', text: ' ' });
      box.appendChild(h('div', { class: 'calc-row' }, h('span', { class: 'lbl', text: 'כמה זה' }), h('span', { class: 'mini', dir: 'ltr' }, tok(a), tok(op), tok(b), tok('='), out)));
      const pad = numpad({ box: out, onOk: v => {
        if (v === '') return;
        const r = calc(a, op, b);
        if (+v === r) { done(r); return; }
        st.wrongs++; st.calcErrs++; st.opWrongs++; shake(out); pad.set('');
        if (!st.follow) st.follow = { op: op, a: a, b: b };
        if (st.opWrongs >= 2) { st.revealed = true; api.wrong('ג׳רלד עוזר: ' + ltr(a + ' ' + SHOW[op] + ' ' + b + ' = ' + r) + '. ' + factHint(a, op, b)); setTimeout(() => { if (box.isConnected) done(r); }, 1400); }
        else api.wrong(factHint(a, op, b));
        api.changed();
      } });
      box.appendChild(pad.el);
    }
    function choose(i, auto) {
      const t = cur(), j = judgeChoice(t, i);
      if (j === 'order') {
        st.wrongs++; st.orderErrs++; st.lineOrder++;
        api.wrong(orderHint(t, i)); const b = box.querySelectorAll('.opbtn'); draw(); shake(box.querySelector('.op-line.now'));
        api.changed(); return;
      }
      if (j === 'alt') { st.alt++; api.say('גם זו דרך נכונה! כאן הסדר לא משנה את התוצאה. בכיתה נוהגים: ' + whyFirst(t, conventionalOp(t))); }
      else if (auto || st.mode === 'learn') api.say(whyFirst(t, i));
      st.pick = i; st.lineOrder = 0; api.progress(); draw();
    }
    function done(r) {
      const t = cur(), op = t[st.pick];
      if (op === '*' || op === '/') st.facts.push({ k: factKey(op, t[st.pick - 1], t[st.pick + 1]), ok: st.opWrongs === 0 });
      st.picks.push(st.pick);
      st.lines.push(applyAt(t, st.pick)); st.pick = null; st.opWrongs = 0;
      if (cur().length === 1) { st.solved = true; api.solved(); draw(); return; }
      api.progress(); draw();
    }
    function drawDirect() {
      const out = h('span', { class: 'slot big-slot', dir: 'ltr', text: ' ' });
      box.appendChild(h('div', { class: 'answer-row' }, h('span', { class: 'lbl', text: 'התשובה הסופית:' }), out));
      const pad = numpad({ box: out, onOk: v => {
        if (v === '') return;
        if (+v === item.answer) { st.solved = true; st.lines = [item.tokens.slice(), [item.answer]]; st.picks = [null]; api.solved(); draw(); return; }
        st.wrongs++; shake(out); pad.set('');
        st.steps = true; api.wrong('בואי נבדוק בשלבים, עם קשת: ' + item.hints[0]); draw(); api.changed();
      } });
      box.appendChild(pad.el);
      box.appendChild(h('button', { class: 'soft-btn', type: 'button', onclick: () => { st.steps = true; api.changed(); draw(); } }, '🌈 לפתור בשלבים עם קשת'));
    }
  }
};
