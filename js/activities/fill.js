// fill.js — השלמת משפט מבנק מילים. לוחצים על מילה והיא נכנסת למקום הריק.
import { h, rich, shake, shuffle } from '../ui/dom.js';
import { pickHint } from './mc.js';

export default {
  type: 'fill',
  kindLabel: 'השלימי את המשפט',
  init(item) { return { order: shuffle(item.words), used: [], wrongs: 0, revealed: false, solved: false }; },
  render(root, item, st, api) {
    const parts = item.sentence.split('___');
    const blank = h('span', { class: 'blank', 'aria-live': 'polite' });
    const paintBlank = (word, cls) => { blank.textContent = word || ' '; blank.className = 'blank' + (cls ? ' ' + cls : ''); };
    paintBlank(st.solved ? item.answer : '', st.solved ? 'ok' : '');
    if (item.prompt) root.appendChild(h('p', { class: 'how' }, rich(item.prompt)));
    root.appendChild(h('h2', { class: 'sentence' }, rich(parts[0]), blank, rich(parts[1])));
    const bank = h('div', { class: 'bank', role: 'group', 'aria-label': 'בנק מילים' });
    let busy = false;
    const btns = st.order.map(w => {
      const b = h('button', { class: 'word', type: 'button', text: w });
      const paint = () => {
        const used = st.used.indexOf(w) >= 0 || (st.solved && w === item.answer);
        b.classList.toggle('used', used);
        b.classList.toggle('glow', !st.solved && st.revealed && w === item.answer);
        b.setAttribute('aria-disabled', used ? 'true' : 'false');
      };
      b._paint = paint; paint();
      b.addEventListener('click', () => {
        if (busy || st.solved || st.used.indexOf(w) >= 0) return;
        if (w === item.answer) { st.solved = true; paintBlank(w, 'ok'); btns.forEach(x => x._paint()); api.solved(); return; }
        busy = true; st.wrongs++; if (st.wrongs >= 2) st.revealed = true;
        paintBlank(w, 'no'); shake(blank);
        api.wrong(pickHint(item, st.wrongs));
        setTimeout(() => { st.used.push(w); busy = false; paintBlank('', ''); btns.forEach(x => x._paint()); api.changed(); }, 900);
      });
      return b;
    });
    btns.forEach(b => bank.appendChild(b));
    root.appendChild(bank);
  }
};
