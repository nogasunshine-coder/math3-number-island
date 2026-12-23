// profiles.js — מסך הפתיחה: שלושה מקומות לפרופילים.
import { h, img } from './dom.js';
import { snd } from './fx.js';
import { icon } from './icons.js';
import * as store from '../core/store.js';
import * as prog from '../core/progress.js';
import { avatarImg } from './avatars.js';

const GRADES = ['', 'א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ז׳', 'ח׳', 'ט׳'];
export function gradeName(g) { return GRADES[g] ? 'כיתה ' + GRADES[g] : ''; }

export default {
  render(main, ctx) {
    const d = store.get();
    const noNames = d.profiles.every(p => !p.name);
    const scene = h('section', { class: 'title-screen' });
    scene.appendChild(h('div', { class: 'logo' },
      h('span', { class: 'logo-badge', text: 'NI' }),
      h('h1', { class: 'logo-title', text: 'איי הלמידה' }),
      h('p', { text: 'בוחרים דמות ויוצאות להרפתקה' })));
    // פרופילים פעילים – כרטיסי צעצוע. פרופיל לא פעיל – רמז קטן ועדין בנפרד.
    const grid = h('div', { class: 'profiles' });
    const ghosts = h('div', { class: 'ghosts' });
    d.profiles.forEach(p => {
      if (!p.active) { ghosts.appendChild(h('div', { class: 'pcard off', 'aria-label': 'מקום פנוי' }, h('span', { class: 'pav empty', 'aria-hidden': 'true' }), h('span', { text: 'מקום פנוי' }))); return; }
      grid.appendChild(h('button', { class: 'pcard', type: 'button', onclick: () => choose(ctx, p) },
        h('span', { class: 'pc-stage' }, avatarImg(p.avatar, 'pav')),
        h('b', { class: 'pc-name', text: ctx.displayName(p) }),
        p.grade ? h('small', { class: 'pc-grade', text: gradeName(p.grade) }) : null));
    });
    scene.appendChild(grid);
    if (ghosts.firstChild) scene.appendChild(ghosts);
    const foot = h('div', { class: 'title-foot' });
    if (noNames) foot.appendChild(h('p', { class: 'note', text: 'להורים: אפשר לתת שמות, כיתות ודמויות באזור ההורים. השמות נשמרים רק במכשיר הזה.' }));
    foot.appendChild(h('button', { class: 'pill-link', type: 'button', onclick: () => { snd.tap(); ctx.go('parents'); } }, icon('lock'), h('span', { text: 'אזור הורים' })));
    scene.appendChild(foot);
    main.appendChild(scene);
  }
};

function choose(ctx, p) {
  snd.tap();
  ctx.pid = p.id;
  const loc = prog.location(p.id);
  if (loc && loc.screen === 'island' && p.islands.indexOf(loc.island) >= 0 && ctx.content.islands[loc.island]) ctx.go('island', { island: loc.island });
  else ctx.go('world');
}
