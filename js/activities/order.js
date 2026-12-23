// order.js — סידור לפי הסדר: לוחצים על הכרטיסים בסדר הנכון, והם נכנסים לשורה הממוספרת.
import { h, rich, shake, shuffle, range } from '../ui/dom.js';
import { pickHint } from './mc.js';

export default {
  type: 'order',
  kindLabel: 'סדרי לפי הסדר',
  init(item) { let o = shuffle(range(item.items.length)); if (o.every((x, i) => x === i)) o = o.slice(1).concat(o[0]); return { order: o, placed: 0, wrongs: 0, stepWrongs: 0, revealed: false, solved: false }; },
  render(root, item, st, api) {
    root.appendChild(h('h2', { class: 'prompt' }, rich(item.prompt)));
    const line = h('ol', { class: 'seq', 'aria-live': 'polite' });
    const pool = h('div', { class: 'pool', role: 'group', 'aria-label': 'כרטיסים לסידור' });
    const paintLine = () => {
      line.textContent = '';
      for (let i = 0; i < item.items.length; i++) {
        line.appendChild(i < st.placed ? h('li', { class: 'slot full' }, h('span', { class: 'n', text: String(i + 1) }), h('span', {}, rich(item.items[i])))
          : h('li', { class: 'slot' + (i === st.placed ? ' next-slot' : '') }, h('span', { class: 'n', text: String(i + 1) })));
      }
    };
    const btns = st.order.map(ix => {
      const b = h('button', { class: 'tile', type: 'button', 'data-i': String(ix) }, rich(item.items[ix]));
      b._paint = () => {
        const used = ix < st.placed;
        b.classList.toggle('used', used);
        b.classList.toggle('glow', !used && st.stepWrongs >= 2 && ix === st.placed);
        b.setAttribute('aria-disabled', used ? 'true' : 'false');
      };
      b.addEventListener('click', () => {
        if (st.solved || ix < st.placed) return;
        if (ix === st.placed) {
          st.placed++; st.stepWrongs = 0; paintLine(); btns.forEach(x => x._paint());
          if (st.placed >= item.items.length) { st.solved = true; api.solved(); } else api.progress();
        } else {
          st.wrongs++; st.stepWrongs++; if (st.stepWrongs >= 2) st.revealed = true;
          btns.forEach(x => x._paint()); shake(b);
          api.wrong(pickHint(item, st.stepWrongs));
        }
      });
      return b;
    });
    paintLine();
    btns.forEach(b => { pool.appendChild(b); b._paint(); });
    root.appendChild(line); root.appendChild(pool);
  }
};
