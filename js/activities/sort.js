// sort.js — מיון פריטים לקבוצות (2 עד 5). פריט אחד בכל פעם; לחיצה על הקבוצה הנכונה מעבירה אותו אליה.
import { h, rich, shake, shuffle, range } from '../ui/dom.js';
import { pickHint } from './mc.js';

export default {
  type: 'sort',
  kindLabel: 'מייני לקבוצות',
  init(item) { return { order: shuffle(range(item.items.length)), i: 0, placed: {}, wrongs: 0, itemWrongs: 0, revealed: false, solved: false }; },
  render(root, item, st, api) {
    root.appendChild(h('h2', { class: 'prompt' }, rich(item.prompt)));
    const card = h('div', { class: 'sort-item', 'aria-live': 'polite' });
    root.appendChild(card);
    const n = item.categories.length;
    const grid = h('div', { class: 'cats c' + n, role: 'group', 'aria-label': 'קבוצות' });
    const cur = () => (st.i < st.order.length ? item.items[st.order[st.i]] : null);
    const paintCard = () => {
      const it = cur();
      card.textContent = '';
      if (!it) { card.appendChild(h('span', { class: 'e', 'aria-hidden': 'true', text: '🧺' })); card.appendChild(h('b', { text: 'מיינת הכול!' })); return; }
      if (it.emoji) card.appendChild(h('span', { class: 'e', 'aria-hidden': 'true', text: it.emoji }));
      card.appendChild(h('b', {}, rich(it.text)));
      card.appendChild(h('small', { text: 'פריט ' + (st.i + 1) + ' מתוך ' + st.order.length + ' · לאיזו קבוצה הוא שייך?' }));
    };
    const btns = item.categories.map(c => {
      const chips = h('span', { class: 'chips', 'aria-hidden': 'true' });
      const b = h('button', { class: 'cat', type: 'button' }, c.emoji ? h('span', { class: 'e', 'aria-hidden': 'true', text: c.emoji }) : null, h('b', {}, rich(c.label)), chips);
      b._paint = () => {
        const list = st.placed[c.id] || [];
        chips.textContent = list.map(ix => item.items[ix].emoji || '•').join('');
        b.setAttribute('aria-label', c.label + (list.length ? ' – ' + list.length + ' פריטים' : ''));
        const it = cur();
        b.classList.toggle('glow', !!it && st.itemWrongs >= 2 && it.category === c.id);
      };
      b.addEventListener('click', () => {
        const it = cur(); if (!it || st.solved) return;
        if (it.category === c.id) {
          (st.placed[c.id] = st.placed[c.id] || []).push(st.order[st.i]);
          st.i++; st.itemWrongs = 0;
          paintCard(); btns.forEach(x => x._paint());
          if (st.i >= st.order.length) { st.solved = true; api.solved(); } else api.progress();
        } else {
          st.wrongs++; st.itemWrongs++;
          if (st.itemWrongs >= 2) st.revealed = true;
          btns.forEach(x => x._paint()); shake(card);
          api.wrong(it.hint || pickHint(item, st.itemWrongs));
        }
      });
      return b;
    });
    btns.forEach(b => { grid.appendChild(b); b._paint(); });
    paintCard();
    root.appendChild(grid);
  }
};
