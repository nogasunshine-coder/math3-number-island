// pickpic.js — מתרגיל לתמונה: איזו תמונה מתאימה לתרגיל?
import { h, clear, shake, shuffle, range } from '../ui/dom.js';
import { scene, expr } from '../ui/mathui.js';

export default {
  type: 'pickpic',
  kindLabel: 'איזו תמונה מתאימה?',
  init(item) { return { order: shuffle(range(item.options.length)), tried: [], wrongs: 0, revealed: false, solved: false }; },
  render(root, item, st, api) {
    const box = h('div', { class: 'pick-act' }); root.appendChild(box);
    draw();
    function draw() {
      clear(box);
      box.appendChild(h('div', { class: 'q-expr' }, expr(item.tokens, { cls: 'big' })));
      box.appendChild(h('p', { class: 'how', text: 'איזו תמונה מתאימה לתרגיל?' }));
      const g = h('div', { class: 'pics' });
      st.order.forEach(ix => {
        const isAns = ix === item.answer, tried = st.tried.indexOf(ix) >= 0;
        const b = h('button', { class: 'pic' + (tried ? ' tried' : '') + (st.solved && isAns ? ' right' : '') + (!st.solved && st.revealed && isAns ? ' glow' : ''), type: 'button',
          'aria-disabled': tried || st.solved ? 'true' : 'false', onclick: () => {
            if (st.solved || tried) return;
            if (isAns) { st.solved = true; api.solved(); draw(); return; }
            st.tried.push(ix); st.wrongs++; if (st.wrongs >= 2) st.revealed = true;
            api.wrong(item.hints[Math.min(st.wrongs - 1, item.hints.length - 1)]); draw(); shake(box.querySelectorAll('.pic')[st.order.indexOf(ix)]);
          } }, scene(item.options[ix], true));
        g.appendChild(b);
      });
      box.appendChild(g);
    }
  }
};
