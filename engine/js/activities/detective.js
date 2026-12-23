// detective.js — בלשים: ג׳רלד פתר וטעה. מוצאים את השורה השגויה, מסבירים מה קרה, ומתקנים.
import { h, clear, shake, rich } from '../ui/dom.js';
import { expr, numpad } from '../ui/mathui.js';

export default {
  type: 'detective',
  kindLabel: 'בלשים: איפה ג׳רלד טעה?',
  init(item) { return { stage: 'find', wrongs: 0, fw: 0, tried: [], rtried: [], revealed: false, solved: false }; },
  render(root, item, st, api) {
    const box = h('div', { class: 'det-act' }); root.appendChild(box);
    draw();
    function draw() {
      clear(box);
      box.appendChild(h('p', { class: 'how', text: st.stage === 'find' ? 'זה הפתרון של ג׳רלד. לחצי על השורה שבה הוא טעה.' : st.stage === 'why' ? 'מה ג׳רלד עשה לא נכון?' : 'עכשיו תקני: מה התשובה הנכונה?' }));
      const list = h('div', { class: 'det-lines' });
      item.lines.forEach((t, i) => {
        const isBad = i === item.bad, tried = st.tried.indexOf(i) >= 0;
        const content = expr(i > 0 && t.indexOf('=') < 0 ? ['='].concat(t) : t);
        if (i === 0) { list.appendChild(h('div', { class: 'det-line first' }, content)); return; }
        const cls = 'det-line' + (st.stage !== 'find' && isBad ? ' bad' : '') + (tried ? ' tried' : '') + (st.stage === 'find' && st.revealed && isBad ? ' glow' : '');
        list.appendChild(st.stage === 'find' ? h('button', { class: cls, type: 'button', 'aria-label': 'שורה ' + (i + 1), onclick: () => tap(i) }, content) : h('div', { class: cls }, content));
      });
      box.appendChild(list);
      if (st.stage === 'why') {
        const g = h('div', { class: 'opts' });
        item.reasons.forEach((r, i) => g.appendChild(h('button', { class: 'opt' + (st.rtried.indexOf(i) >= 0 ? ' tried' : ''), type: 'button', onclick: () => why(i) }, h('span', { class: 't' }, 'ג׳רלד ' + r.text))));
        box.appendChild(g);
      }
      if (st.stage === 'fix' || st.solved) {
        const out = h('span', { class: 'slot now big-slot', dir: 'ltr', text: st.solved ? String(item.answer) : ' ' });
        box.appendChild(h('div', { class: 'q-expr' }, expr(item.tokens.concat(['=', '?']), { cls: 'big', slot: out })));
        if (st.solved) { out.className = 'slot ok big-slot'; return; }
        const pad = numpad({ box: out, onOk: v => {
          if (v === '') return;
          if (+v === item.answer) { st.solved = true; api.solved(); draw(); return; }
          st.wrongs++; st.fw++; shake(out); pad.set('');
          if (st.fw >= 2) { st.revealed = true; api.wrong(item.explain); st.solved = true; api.solved(); draw(); return; }
          api.wrong(item.hints[1]); api.changed();
        } });
        box.appendChild(pad.el);
      }
    }
    function tap(i) {
      if (i === item.bad) { st.stage = 'why'; api.say('מצאת! ' + (st.wrongs ? '' : 'עין של בלשית 🔎')); api.progress(); draw(); return; }
      st.tried.push(i); st.wrongs++; if (st.wrongs >= 2) st.revealed = true;
      api.wrong(i < item.bad ? 'השורה הזאת דווקא נכונה. בדקי את השורה הבאה.' : 'הטעות קרתה קודם. בדקי שורה מוקדמת יותר.'); draw();
    }
    function why(i) {
      const r = item.reasons[i];
      if (r.ok) { st.stage = 'fix'; api.say('בדיוק! ג׳רלד ' + r.text + '.'); api.progress(); draw(); return; }
      st.rtried.push(i); st.wrongs++; if (st.rtried.length >= 2) { st.revealed = true; st.stage = 'fix'; api.wrong('ג׳רלד ' + item.reasons.filter(x => x.ok)[0].text + '.'); draw(); return; }
      api.wrong(item.hints[0]); draw();
    }
  }
};
