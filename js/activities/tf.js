// tf.js — נכון או לא נכון. שתי אפשרויות בלבד: אחרי טעות אחת התשובה כבר ידועה, ולכן נחשבת "נחשפה".
import { h, rich, shake } from '../ui/dom.js';
import { pickHint } from './mc.js';

export default {
  type: 'tf',
  kindLabel: 'נכון או לא נכון?',
  init() { return { tried: [], wrongs: 0, revealed: false, solved: false }; },
  render(root, item, st, api) {
    root.appendChild(h('h2', { class: 'prompt tf-statement' }, rich(item.statement)));
    const grid = h('div', { class: 'opts two tf', role: 'group', 'aria-label': 'נכון או לא נכון' });
    const btns = [true, false].map(v => {
      const k = v ? 't' : 'f';
      const b = h('button', { class: 'opt tf-' + k, type: 'button' }, h('span', { class: 'e', 'aria-hidden': 'true', text: v ? '✔️' : '✖️' }), h('span', { class: 't', text: v ? 'נכון' : 'לא נכון' }));
      const paint = () => {
        const tried = st.tried.indexOf(k) >= 0;
        b.classList.toggle('tried', tried);
        b.classList.toggle('right', st.solved && v === item.answer);
        b.classList.toggle('glow', !st.solved && st.revealed && v === item.answer);
        b.setAttribute('aria-disabled', st.solved || tried ? 'true' : 'false');
      };
      b._paint = paint; paint();
      b.addEventListener('click', () => {
        if (st.solved || st.tried.indexOf(k) >= 0) return;
        if (v === item.answer) { st.solved = true; btns.forEach(x => x._paint()); api.solved(); return; }
        st.tried.push(k); st.wrongs++; st.revealed = true;
        btns.forEach(x => x._paint()); shake(b);
        api.wrong(pickHint(item, st.wrongs));
      });
      return b;
    });
    btns.forEach(b => grid.appendChild(b));
    root.appendChild(grid);
  }
};
