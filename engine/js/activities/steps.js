// steps.js — פותרים בדרך חכמה: אסטרטגיה בשלבים, עם איור עזר ומקלדת מספרים.
// שלוש רמות (item.level):
//   learn  – "לומדים יחד": ג׳רלד מדגים את השלב הראשון, האיור והסבר פתוחים.
//   guided – "מתרגלים עם ג׳רלד": בוחרים דרך (כל דרך תקינה מתקבלת), ממלאים שלב־שלב. האיור פתוח רק כשצריך (item.vis).
//   solo   – "אני יכולה לבד": כותבים ישר את התשובה. אפשר לבקש "לפרק לשלבים" – בלי שום עונש.
// סולם רמזים: 1 – תזכורת לאסטרטגיה · 2 – איור/פירוק · 3 – הפתרון המוסבר (נחשב "אחרי חשיפה").
import { h, clear, shake, rich } from '../ui/dom.js';
import { expr, numpad, visual } from '../ui/mathui.js';

export default {
  type: 'steps',
  kindLabel: 'פותרים בדרך חכמה',
  init(item) {
    const mode = item.level || 'guided';
    const one = item.paths.length === 1;
    const st = { mode: mode, path: mode === 'learn' || (mode === 'guided' && one) ? item.primary || 0 : null, li: 0, vals: [], wrongs: 0, lw: 0,
      revealed: false, solved: false, vis: mode === 'learn' || item.vis === true, split: false, demo: false, facts: [] };
    if (mode === 'learn') { const p = item.paths[st.path]; if (p.lines.length > 1) { st.vals[0] = p.lines[0].a; st.li = 1; st.demo = true; } }
    return st;
  },
  render(root, item, st, api) {
    const box = h('div', { class: 'steps-act' }); root.appendChild(box);
    draw();
    function draw() {
      clear(box);
      box.appendChild(h('div', { class: 'q-expr' }, expr(item.tokens.concat(['=', '?']), { cls: 'big', slot: h('span', { class: 'tk q final' + (st.solved ? ' ok' : ''), text: st.solved ? String(item.answer) : '?' }) })));
      if (item.title) box.appendChild(h('p', { class: 'how', text: item.title }));
      if (st.solved) { drawLines(true); return; }
      if (st.mode === 'solo' && !st.split) return drawDirect();
      if (st.path === null) return drawChoose();
      drawLines(false);
    }
    // --- רמת "לבד": תשובה ישירה ---
    function drawDirect() {
      const out = h('span', { class: 'slot big-slot', dir: 'ltr', 'aria-live': 'polite' });
      box.appendChild(h('div', { class: 'answer-row' }, h('span', { class: 'lbl', text: 'התשובה שלי:' }), out));
      const pad = numpad({ box: out, onOk: v => {
        if (v === '') return;
        if (+v === item.answer) { st.solved = true; st.facts.push({ k: item.fact, ok: st.wrongs === 0 }); api.solved(); draw(); return; }
        st.wrongs++; shake(out); pad.set('');
        if (st.wrongs === 1) api.wrong(item.hints[0]);
        else { st.split = true; st.vis = true; api.wrong('בואי נפרק לשלבים יחד, עם ציור.'); draw(); }
        api.changed();
      } });
      box.appendChild(pad.el);
      box.appendChild(h('button', { class: 'soft-btn', type: 'button', onclick: () => { st.split = true; api.changed(); draw(); } }, '🧩 לפרק לשלבים'));
    }
    // --- בחירת דרך: כל הדרכים תקינות ---
    function drawChoose() {
      box.appendChild(h('p', { class: 'how', text: item.paths.length > 1 ? 'איך נפתור? כל דרך נכונה – בחרי את זו שנוחה לך.' : 'בואי נפתור בשלבים.' }));
      const g = h('div', { class: 'paths' });
      item.paths.forEach((p, i) => g.appendChild(h('button', { class: 'path-btn', type: 'button', onclick: () => { st.path = i; st.li = 0; st.vals = []; api.progress(); draw(); } },
        h('b', { text: p.name }), h('span', { class: 'ex', dir: 'ltr', text: plain(p.lines[0]) + ' …' }))));
      box.appendChild(g);
    }
    // --- השלבים ---
    function drawLines(done) {
      const p = item.paths[st.path === null ? item.primary || 0 : st.path];
      if (!done) box.appendChild(h('div', { class: 'path-tag' }, h('b', { text: p.name }), item.paths.length > 1 && st.mode !== 'learn' ? h('button', { class: 'link-btn', type: 'button', text: 'דרך אחרת', onclick: () => { st.path = null; st.li = 0; st.vals = []; st.lw = 0; api.changed(); draw(); } }) : null));
      if (!done) {
        if (st.vis && p.visual) box.appendChild(h('div', { class: 'vis' }, visual(p.visual)));
        else if (p.visual) box.appendChild(h('button', { class: 'soft-btn', type: 'button', onclick: () => { st.vis = true; api.changed(); draw(); } }, '📐 להראות ציור'));
      }
      const list = h('ol', { class: 'lines' });
      let slot = null;
      p.lines.forEach((l, i) => {
        if (!done && i > st.li) return;
        const filled = done || i < st.li;
        const s = h('span', { class: 'slot' + (filled ? ' ok' : ' now'), dir: 'ltr', text: filled ? String(st.vals[i] !== undefined ? st.vals[i] : l.a) : ' ' });
        if (!filled) slot = s;
        const li = h('li', { class: 'line' + (filled ? ' done' : ' now') + (st.demo && i === 0 ? ' demo' : '') }, expr(l.t, { slot: s }));
        if (!done && (i === st.li || (st.demo && i === 0)) && l.say && (st.mode === 'learn' || st.split || item.vis === true || st.lw > 0))
          li.appendChild(h('div', { class: 'say' }, st.demo && i === 0 ? h('b', { text: 'ג׳רלד מראה: ' }) : null, rich(l.say)));
        list.appendChild(li);
      });
      box.appendChild(list);
      if (done || !slot) return;
      const pad = numpad({ box: slot, onOk: v => {
        if (v === '') return;
        const l = p.lines[st.li];
        if (+v === l.a) {
          st.vals[st.li] = +v; st.li++; st.lw = 0;
          if (st.li >= p.lines.length) { st.solved = true; st.facts.push({ k: item.fact, ok: st.wrongs === 0 }); api.solved(); draw(); return; }
          api.progress(); draw(); return;
        }
        st.wrongs++; st.lw++; shake(slot); pad.set('');
        if (st.lw === 1) api.wrong(l.say || item.hints[0]);
        else if (st.lw === 2 && p.visual && !st.vis) { st.vis = true; api.wrong('הנה ציור שיעזור: ' + (l.say || '')); draw(); }
        else { st.revealed = true; st.vals[st.li] = l.a; st.li++; st.lw = 0; api.wrong('ג׳רלד עוזר: ' + showLine(l, true) + '. ' + (l.say || ''));
          if (st.li >= p.lines.length) { st.solved = true; st.facts.push({ k: item.fact, ok: false }); api.solved(); } draw(); }
        api.changed();
      } });
      box.appendChild(pad.el);
    }
  }
};
function plain(l) { const S = { '+': '+', '-': '−', '*': '×', '/': ':', '=': '=' }; return l.t.map(x => (x === '?' ? '▢' : typeof x === 'number' ? x : S[x])).join(' '); }
function showLine(l, withAns) {
  const S = { '+': '+', '-': '−', '*': '×', '/': ':', '=': '=' };
  return '{ltr:' + l.t.map(x => (x === '?' ? (withAns ? l.a : '▢') : typeof x === 'number' ? x : S[x])).join(' ') + '}';
}
