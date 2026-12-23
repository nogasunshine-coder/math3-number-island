// toolbox.js — ארגז הכלים של ג׳רלד: כל אסטרטגיה עם ציור, הסבר "למה זה עובד" ודוגמה שנפתחת שלב אחרי שלב.
// נפתח מכל שאלה (כפתור 🧰) ומהמפה. פתיחה אינה רמז ואינה נספרת – זה כלי, לא עונש.
import { h, clear, rich, img } from './dom.js';
import { snd } from './fx.js';
import { expr, visual, scene } from './mathui.js';
import { generate, rng } from '../core/gen.js';
import { solve } from '../core/expr.js';
import { whyFirst } from '../activities/ops.js';

export function openToolbox(isl, skill) {
  const tools = isl.toolbox || [];
  const back = h('div', { class: 'modal tb-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'ארגז הכלים' });
  const sheet = h('div', { class: 'sheet toolbox' });
  back.appendChild(sheet);
  const close = () => { if (back.parentNode) back.parentNode.removeChild(back); };
  back.addEventListener('click', e => { if (e.target === back) close(); });
  const rel = tools.filter(t => skill && t.skills && t.skills.indexOf(skill) >= 0);
  if (rel.length === 1) detail(rel[0]); else list();
  document.body.appendChild(back);

  function head(title, onBack) {
    return h('div', { class: 'tb-head' },
      onBack ? h('button', { class: 'round-btn', type: 'button', 'aria-label': 'לכל הכלים', text: '→', onclick: () => { snd.tap(); onBack(); } }) : h('span', { class: 'tb-icon', text: '🧰' }),
      h('h2', { text: title }),
      h('button', { class: 'round-btn', type: 'button', 'aria-label': 'סגירה', text: '✕', onclick: () => { snd.tap(); close(); } }));
  }
  function list() {
    clear(sheet);
    sheet.appendChild(head('ארגז הכלים של ג׳רלד'));
    sheet.appendChild(h('p', { class: 'tb-sub', text: 'כל כלי הוא דרך חכמה לחשב. אפשר לחזור אליהם מתי שרוצים.' }));
    const g = h('div', { class: 'tb-grid' });
    const order = rel.concat(tools.filter(t => rel.indexOf(t) < 0));
    order.forEach(t => g.appendChild(h('button', { class: 'tb-card' + (rel.indexOf(t) >= 0 ? ' rel' : ''), type: 'button', onclick: () => { snd.tap(); detail(t); } },
      h('span', { class: 'e', 'aria-hidden': 'true', text: t.emoji || '🔧' }), h('b', { text: t.title }), t.short ? h('small', { text: t.short }) : null)));
    sheet.appendChild(g);
    const f = sheet.querySelector('button.tb-card'); if (f) f.focus();
  }
  function detail(t) {
    clear(sheet);
    sheet.appendChild(head(t.title, tools.length > 1 ? list : null));
    const ex = t.example ? generate(Object.assign({ id: 'tb' }, t.example), rng(7)) : null;
    let path = ex && ex.paths ? ex.paths.filter(p => !t.path || p.id === t.path)[0] || ex.paths[0] : null;
    if (ex && ex.type === 'ops') path = { lines: solve(ex.tokens).steps.map(st => ({ t: [st.tokens[st.at - 1], st.tokens[st.at], st.tokens[st.at + 1], '=', '?'], a: st.result, say: whyFirst(st.tokens, st.at) })) };
    if (ex && ex.type === 'build') { sheet.appendChild(h('div', { class: 'tb-why' }, img('art/shared/guide.png', '', 'tb-guide'), h('p', null, rich(t.why)))); sheet.appendChild(scene(ex.scene)); sheet.appendChild(h('div', { class: 'q-expr' }, expr(ex.model.concat(['=', ex.total]), { cls: 'big' }))); return; }
    sheet.appendChild(h('div', { class: 'tb-why' }, img('art/shared/guide.png', '', 'tb-guide'), h('p', null, rich(t.why))));
    if (path) {
      sheet.appendChild(h('div', { class: 'q-expr' }, expr(ex.tokens.concat(['=', '?']), { cls: 'big' })));
      if (path.visual) sheet.appendChild(h('div', { class: 'vis' }, visual(path.visual)));
      const lines = h('ol', { class: 'lines tb-lines' }); sheet.appendChild(lines);
      let n = 0;
      const nextBtn = h('button', { class: 'next', type: 'button', onclick: () => {
        if (n >= path.lines.length) { snd.tap(); clear(lines); n = 0; nextBtn.textContent = 'השלב הבא ▶'; return; }
        snd.pop(); step(); } }, 'השלב הבא ▶');
      const step = () => {
        const l = path.lines[n++];
        const filled = l.t.map(x => (x === '?' ? l.a : x));
        lines.appendChild(h('li', { class: 'line done' }, expr(filled), l.say ? h('div', { class: 'say' }, rich(l.say)) : null));
        if (n >= path.lines.length) nextBtn.textContent = 'מההתחלה ↺';
      };
      sheet.appendChild(nextBtn);
      nextBtn.focus();
    }
    if (t.tip) sheet.appendChild(h('p', { class: 'tb-tip' }, rich(t.tip)));
  }
}
