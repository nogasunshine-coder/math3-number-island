// match.js — התאמת זוגות: לוחצים על מילה (ימין) ואז על הפירוש שלה (שמאל).
// מצב נשמר: סדר העמודות, הזוגות שכבר הותאמו, מה נבחר, טעויות.
import { h, rich, shake, shuffle, range } from '../ui/dom.js';
import { pickHint } from './mc.js';

export default {
  type: 'match',
  kindLabel: 'התאימי זוגות',
  init(item) { const n = item.pairs.length; return { lo: shuffle(range(n)), ro: shuffle(range(n)), done: [], sel: null, wrongs: 0, pairWrongs: 0, revealed: false, solved: false }; },
  render(root, item, st, api) {
    root.appendChild(h('h2', { class: 'prompt' }, rich(item.prompt)));
    root.appendChild(h('p', { class: 'how', text: 'לחצי על מילה מימין, ואז על הפירוש שלה משמאל' }));
    const L = h('div', { class: 'mcol left-terms', role: 'group', 'aria-label': 'מילים' });
    const R = h('div', { class: 'mcol right-defs', role: 'group', 'aria-label': 'פירושים' });
    const lb = {}, rb = {};
    const paint = () => {
      Object.keys(lb).forEach(i => {
        i = +i; const d = st.done.indexOf(i) >= 0;
        lb[i].classList.toggle('done', d); lb[i].classList.toggle('sel', st.sel === i);
        rb[i].classList.toggle('done', d);
        rb[i].classList.toggle('glow', !d && st.sel === i && st.pairWrongs >= 2);
        lb[i].setAttribute('aria-pressed', st.sel === i ? 'true' : 'false');
      });
    };
    st.lo.forEach(i => {
      const b = h('button', { class: 'mitem term', type: 'button', 'data-i': String(i) }, rich(item.pairs[i].left));
      b.addEventListener('click', () => { if (st.solved || st.done.indexOf(i) >= 0) return; if (st.sel !== i) st.pairWrongs = 0; st.sel = i; paint(); api.changed(); });
      lb[i] = b; L.appendChild(b);
    });
    st.ro.forEach(i => {
      const b = h('button', { class: 'mitem def', type: 'button', 'data-i': String(i) }, rich(item.pairs[i].right));
      b.addEventListener('click', () => {
        if (st.solved || st.done.indexOf(i) >= 0) return;
        if (st.sel === null) { shake(L); return; }
        if (st.sel === i) {
          st.done.push(i); st.sel = null; st.pairWrongs = 0; paint();
          if (st.done.length === item.pairs.length) { st.solved = true; api.solved(); } else api.progress();
        } else {
          st.wrongs++; st.pairWrongs++; if (st.pairWrongs >= 2) st.revealed = true;
          paint(); shake(b);
          api.wrong(pickHint(item, st.pairWrongs));
        }
      });
      rb[i] = b; R.appendChild(b);
    });
    root.appendChild(h('div', { class: 'match' }, L, R));
    paint();
  }
};
