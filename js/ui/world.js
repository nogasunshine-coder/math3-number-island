import { clearTheme } from './island.js';
// world.js — מפת העולם: ים, איים רחוקים (רמזים באיור בלבד) והאיים ששויכו לפרופיל.
// מיקום כל אי מגיע מ-content/islands.json. השלט של האי הוא חלק מהעולם (לוח עץ), לא כרטיס.
import { h, img } from './dom.js';
import { snd } from './fx.js';
import * as prog from '../core/progress.js';

export default {
  render(main, ctx) {
    clearTheme();
    const p = ctx.profile();
    const mine = p.islands.filter(id => ctx.content.islands[id]);
    main.appendChild(h('div', { class: 'screen-head' },
      h('div', { class: 'plaque' }, h('h1', { text: 'לאן מפליגות היום?' }), h('small', { text: 'בחרי אי כדי להתחיל' }))));
    const map = h('div', { class: 'map world' }, img('art/world/world.svg', '', 'map-art'));
    mine.forEach(id => {
      const isl = ctx.content.islands[id];
      const e = isl.entry;
      const st = prog.islandState(p.id, id);
      const total = isl.data.stations.length;
      const done = st.stationsDone.length;
      map.appendChild(h('button', { class: 'island-pin', type: 'button', style: 'left:' + e.world[0] + '%;top:' + e.world[1] + '%',
        'aria-label': isl.data.title + ', ' + done + ' מתוך ' + total + ' תחנות' + (st.trophy ? ', האוצר נפתח' : ''),
        onclick: () => { snd.tap(); ctx.go('island', { island: id }); } },
        img(e.thumb, '', 'thumb'),
        h('span', { class: 'pin-label' }, h('b', { text: isl.data.title }), h('small', { text: st.trophy ? 'האוצר נפתח!' : done + ' מתוך ' + total + ' תחנות' }))));
    });
    main.appendChild(h('div', { class: 'map-frame' }, map));
    if (!mine.length) main.appendChild(h('p', { class: 'note', text: 'עוד אין כאן איים. הורים יכולים לשייך איים באזור ההורים.' }));
    else main.appendChild(h('p', { class: 'world-hint', text: 'עוד איים מחכים מעבר לעננים…' }));
    if (ctx.content.problems.length) main.appendChild(h('p', { class: 'note', text: 'אי אחד או יותר לא נטען בגלל שגיאה בקובץ. הפרטים באזור ההורים.' }));
  }
};
