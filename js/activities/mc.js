// mc.js — בחירה מרובה. מצב נשמר: סדר האפשרויות, מה כבר נוסה, מספר טעויות, האם נחשפה התשובה.
import { h, rich, shake, shuffle, range } from '../ui/dom.js';

export default {
  type: 'mc',
  kindLabel: 'בחרי את התשובה הנכונה',
  init(item) { return { order: shuffle(range(item.options.length)), tried: [], wrongs: 0, revealed: false, solved: false }; },
  render(root, item, st, api) {
    const short = item.options.every(o => o.text.length <= 14);
    const head = h('div', { class: 'q-head' },
      item.emoji ? h('div', { class: 'q-emoji', 'aria-hidden': 'true', text: item.emoji }) : null,
      h('h2', { class: 'prompt' }, rich(item.prompt)));
    const grid = h('div', { class: 'opts' + (short ? ' two' : ''), role: 'group', 'aria-label': 'אפשרויות' });
    const btns = st.order.map(ix => {
      const o = item.options[ix];
      const isAns = o.text === item.answer;
      const b = h('button', { class: 'opt', type: 'button' }, o.emoji ? h('span', { class: 'e', 'aria-hidden': 'true', text: o.emoji }) : null, h('span', { class: 't' }, rich(o.text)));
      const paint = () => {
        b.classList.toggle('tried', st.tried.indexOf(ix) >= 0);
        b.classList.toggle('right', st.solved && isAns);
        b.classList.toggle('glow', !st.solved && st.revealed && isAns);
        b.setAttribute('aria-disabled', st.solved || st.tried.indexOf(ix) >= 0 ? 'true' : 'false');
        if (st.tried.indexOf(ix) >= 0) b.setAttribute('aria-label', o.text + ' – לא זאת');
        if (st.solved && isAns) b.setAttribute('aria-label', o.text + ' – נכון!');
      };
      b._paint = paint; paint();
      b.addEventListener('click', () => {
        if (st.solved || st.tried.indexOf(ix) >= 0) return;
        if (isAns) { st.solved = true; btns.forEach(x => x._paint()); api.solved(); return; }
        st.tried.push(ix); st.wrongs++;
        if (st.wrongs >= 2) st.revealed = true;
        btns.forEach(x => x._paint()); shake(b);
        api.wrong(o.hint || pickHint(item, st.wrongs));
      });
      return b;
    });
    btns.forEach(b => grid.appendChild(b));
    root.appendChild(head); root.appendChild(grid);
  }
};

export function pickHint(item, wrongs) {
  const hs = item.hints || [];
  return hs.length ? hs[Math.min(wrongs - 1, hs.length - 1)] : 'נסי שוב, את יכולה!';
}
