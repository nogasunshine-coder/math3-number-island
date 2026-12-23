// build.js — מתמונה לתרגיל: כותבים תרגיל שמתאר את התמונה (קופסאות / מטבעות), ואז מחשבים כמה בסך הכול.
// כל תרגיל נכון מתקבל: סדר אחר, 3×5 במקום 5×3, או חיבור חוזר – אם המספרים מהתמונה והערך נכון.
// learn/guided: תבנית עם מקומות ריקים (▢ × ▢ + ▢) · solo: כתיבה חופשית עם מקשי פעולות.
import { h, clear, shake } from '../ui/dom.js';
import { numpad, scene, expr, tok } from '../ui/mathui.js';
import { checkBuilt } from '../core/gen.js';
import { SHOW, parse } from '../core/expr.js';

export default {
  type: 'build',
  kindLabel: 'כותבים תרגיל לתמונה',
  init(item) {
    const mode = item.level || 'guided';
    return { mode: mode, stage: 'expr', toks: [], slots: item.model.map(x => (typeof x === 'number' ? '' : x)), si: 0, wrongs: 0, tw: 0, revealed: false, solved: false, expr: null };
  },
  render(root, item, st, api) {
    const box = h('div', { class: 'build-act' }); root.appendChild(box);
    draw();
    function draw() {
      clear(box);
      box.appendChild(scene(item.scene));
      if (st.stage === 'expr') return st.mode === 'solo' ? drawFree() : drawTemplate();
      drawTotal();
    }
    function accept(t) {
      st.expr = t; st.stage = 'total'; api.say(st.revealed ? 'ככה כותבים את התמונה בתרגיל. עכשיו – כמה בסך הכול?' : 'תרגיל מצוין! עכשיו – כמה בסך הכול?'); api.progress(); draw();
    }
    function judge(t) {
      const r = checkBuilt(t, item);
      if (r === 'ok') { accept(t); return; }
      st.wrongs++;
      if (st.wrongs >= 3) { st.revealed = true; api.wrong(item.hints[1]); accept(item.model.slice()); return; }
      api.wrong(r === 'short' ? 'כתבי תרגיל עם פעולה – לא רק את התוצאה.' : r === 'nums' ? 'השתמשי במספרים שרואים בתמונה: כמה קבוצות, כמה בכל קבוצה, ערך המטבע.' : item.hints[st.wrongs >= 2 ? 1 : 0]);
      shake(box.querySelector('.expr')); api.changed();
    }
    // --- תבנית: ממלאים מספרים במקומות הריקים ---
    function drawTemplate() {
      box.appendChild(h('p', { class: 'how', text: item.scene.kind === 'coins' ? 'לכל סוג מטבע: ערך המטבע × כמה מטבעות.' : 'כמה קופסאות × כמה בכל קופסה, ועוד מה שבנפרד.' }));
      const row = h('div', { class: 'expr build-row', dir: 'ltr' });
      let cur = null;
      st.slots.forEach((x, i) => {
        if (typeof item.model[i] !== 'number') { row.appendChild(tok(x)); return; }
        const s = h('button', { class: 'slot' + (i === st.si ? ' now' : x !== '' ? ' ok' : ''), type: 'button', dir: 'ltr', text: x === '' ? ' ' : String(x),
          'aria-label': 'מקום ' + (i / 2 + 1), onclick: () => { st.si = i; draw(); } });
        if (i === st.si) cur = s;
        row.appendChild(s);
      });
      box.appendChild(row);
      const pad = numpad({ box: cur, max: 2, okLabel: '➜', onOk: v => {
        if (v === '') return;
        st.slots[st.si] = +v;
        const next = st.slots.findIndex((x, i) => typeof item.model[i] === 'number' && x === '');
        if (next >= 0) { st.si = next; api.changed(); draw(); return; }
        judge(st.slots.slice());
        if (st.stage === 'expr') { st.slots = item.model.map(x => (typeof x === 'number' ? '' : x)); st.si = 0; draw(); }
      } });
      if (st.slots[st.si] !== '') pad.set(st.slots[st.si]);
      box.appendChild(pad.el);
    }
    // --- כתיבה חופשית ---
    function drawFree() {
      box.appendChild(h('p', { class: 'how', text: 'כתבי תרגיל שמתאר את התמונה. אפשר בכל סדר.' }));
      const shown = h('div', { class: 'expr build-row free', dir: 'ltr', 'aria-live': 'polite' });
      const paint = () => { clear(shown); if (!st.toks.length) shown.appendChild(h('span', { class: 'ph', text: '…' })); st.toks.forEach(c => shown.appendChild(h('span', { class: 'tk ' + (/[0-9]/.test(c) ? 'n' : 'op'), text: SHOW[c] || c }))); };
      paint(); box.appendChild(shown);
      const pad = numpad({ ops: true, okLabel: '✓',
        onKey: k => { if (st.toks.length >= 20) return; const last = st.toks[st.toks.length - 1]; if (!/[0-9]/.test(k) && (!last || !/[0-9]/.test(last))) return; if (/[0-9]/.test(k) && last && /[0-9]/.test(last) && /[0-9]/.test(st.toks[st.toks.length - 2] || '')) return; st.toks.push(k); paint(); api.changed(); },
        onDel: () => { st.toks.pop(); paint(); api.changed(); },
        onOk: () => { judge(parse(st.toks) || []); if (st.stage === 'expr') { paint(); } } });
      box.appendChild(pad.el);
    }
    // --- כמה בסך הכול ---
    function drawTotal() {
      const out = h('span', { class: 'slot now big-slot', dir: 'ltr', text: st.solved ? String(item.total) : ' ' });
      box.appendChild(h('div', { class: 'q-expr' }, expr(st.expr.concat(['=', '?']), { cls: 'big', slot: out })));
      box.appendChild(h('p', { class: 'how', text: item.question }));
      if (st.solved) { out.className = 'slot ok big-slot'; return; }
      const pad = numpad({ box: out, onOk: v => {
        if (v === '') return;
        if (+v === item.total) { st.solved = true; api.solved(); draw(); return; }
        st.wrongs++; st.tw++; shake(out); pad.set('');
        if (st.tw >= 2) { st.revealed = true; api.wrong('קודם הכפל: {ltr:' + item.explain + '}'); st.solved = true; api.solved(); draw(); return; }
        api.wrong('חשבי לפי סדר הפעולות: קודם הכפל, ואחר כך החיבור.'); api.changed();
      } });
      box.appendChild(pad.el);
    }
  }
};
