// parents.js — אזור הורים (שלב ב׳): עריכת פרופילים, שיוך איים, ותוכן שממתין לבדיקה.
// השער הוא הגנה מפני לחיצה מקרית של ילדים בלבד – לא אמצעי אבטחה.
import { h, img, clear } from './dom.js';
import { snd } from './fx.js';
import * as store from '../core/store.js';
import * as prog from '../core/progress.js';
import { reviewList } from '../core/validate.js';
import { gradeName } from './profiles.js';
import { AVATARS, avatarImg } from './avatars.js';


export default {
  render(main, ctx) {
    const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4);
    const box = h('div', { class: 'card gate' },
      h('h1', { text: '🔒 אזור הורים' }),
      h('p', { text: 'כדי להיכנס, כתבו את התשובה: ' + a + ' × ' + b + ' = ?' }));
    const inp = h('input', { type: 'number', inputmode: 'numeric', 'aria-label': 'תשובה', class: 'inp' });
    const msg = h('p', { class: 'soft', 'aria-live': 'polite' });
    const go = () => { if (Number(inp.value) === a * b) { panel(main, ctx); } else { msg.textContent = 'לא נכון, נסו שוב.'; inp.value = ''; } };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    box.appendChild(inp); box.appendChild(msg);
    box.appendChild(h('div', { class: 'row' }, h('button', { class: 'next', type: 'button', text: 'כניסה', onclick: go }), h('button', { class: 'link', type: 'button', text: 'חזרה', onclick: () => ctx.go(ctx.homeScreen || 'profiles') })));
    box.appendChild(h('p', { class: 'soft small', text: 'זו הגנה מפני לחיצה מקרית בלבד, לא אמצעי אבטחה.' }));
    main.appendChild(box);
    inp.focus();
  }
};

function panel(main, ctx) {
  clear(main);
  if (ctx.app && ctx.app.standalone) { standalonePanel(main, ctx); return; }
  const d = store.get();
  main.appendChild(h('div', { class: 'parents-head' }, h('h1', { text: 'אזור הורים' }), h('button', { class: 'link', type: 'button', text: 'סיום ←', onclick: () => ctx.go('profiles') })));

  d.profiles.forEach(p => main.appendChild(profileCard(ctx, p)));

  // תוכן שממתין לבדיקה
  const rev = h('div', { class: 'card' }, h('h2', { text: 'תוכן שממתין לבדיקה' }),
    h('p', { class: 'soft', text: 'שאלות שסומנו needsReview. התוכן לא שונה – צריך לאמת מול דף החזרה לפני מסירת האי לילדה.' }));
  Object.keys(ctx.content.islands).forEach(id => {
    const isl = ctx.content.islands[id].data;
    const list = reviewList(isl);
    rev.appendChild(h('h3', { text: isl.title + ' (' + list.length + ')' }));
    const ul = h('ul', { class: 'review' });
    list.forEach(r => ul.appendChild(h('li', {}, h('b', { text: r.station + ' · ' + r.key }), h('div', { text: r.text || '' }), h('div', { class: 'soft', text: r.note }))));
    rev.appendChild(ul);
  });
  ctx.content.problems.forEach(pr => {
    rev.appendChild(h('h3', { text: 'שגיאה בקובץ האי ' + pr.island }));
    const ul = h('ul', { class: 'review' }); pr.errors.forEach(e => ul.appendChild(h('li', { text: (e.path ? e.path + ': ' : '') + e.msg }))); rev.appendChild(ul);
  });
  main.appendChild(rev);
  main.appendChild(h('p', { class: 'soft small', text: 'כל הנתונים נשמרים רק במכשיר הזה ולא נשלחים לשום שרת. גיבוי ושחזור יתווספו בשלב הבא.' }));
}

function profileCard(ctx, p) {
  const card = h('div', { class: 'card pedit' });
  const save = () => { store.save(); };
  card.appendChild(h('h2', { text: 'פרופיל ' + p.slot + (p.name ? ' – ' + p.name : '') }));
  const active = h('input', { type: 'checkbox', id: 'act-' + p.id }); active.checked = p.active;
  active.addEventListener('change', () => { p.active = active.checked; save(); });
  card.appendChild(h('label', { class: 'chk', for: 'act-' + p.id }, active, ' פרופיל פעיל'));

  const name = h('input', { type: 'text', class: 'inp', id: 'nm-' + p.id, maxlength: '20', value: p.name || '', placeholder: 'שם (נשמר רק במכשיר)' });
  name.addEventListener('input', () => { p.name = name.value.slice(0, 20); save(); });
  card.appendChild(h('label', { for: 'nm-' + p.id, text: 'שם' })); card.appendChild(name);

  const grade = h('select', { class: 'inp', id: 'gr-' + p.id });
  for (let g = 1; g <= 9; g++) { const o = h('option', { value: String(g), text: gradeName(g) }); if (g === p.grade) o.selected = true; grade.appendChild(o); }
  grade.addEventListener('change', () => { p.grade = Number(grade.value); save(); });
  card.appendChild(h('label', { for: 'gr-' + p.id, text: 'כיתה' })); card.appendChild(grade);

  card.appendChild(h('div', { class: 'lbl', text: 'דמות' }));
  const avs = h('div', { class: 'avs', role: 'radiogroup', 'aria-label': 'דמות' });
  AVATARS.forEach(a => {
    const b = h('button', { type: 'button', class: 'avb' + (p.avatar === a ? ' on' : ''), role: 'radio', 'aria-checked': p.avatar === a ? 'true' : 'false', 'aria-label': 'דמות ' + a.slice(1) }, avatarImg(a));
    b.addEventListener('click', () => { p.avatar = a; save(); avs.querySelectorAll('.avb').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-checked', 'false'); }); b.classList.add('on'); b.setAttribute('aria-checked', 'true'); });
    avs.appendChild(b);
  });
  card.appendChild(avs);

  card.appendChild(h('div', { class: 'lbl', text: 'איים' }));
  ctx.content.list.forEach(e => {
    const isl = ctx.content.islands[e.id];
    const cb = h('input', { type: 'checkbox', id: 'is-' + p.id + '-' + e.id, disabled: isl ? null : true }); cb.checked = p.islands.indexOf(e.id) >= 0;
    cb.addEventListener('change', () => { const i = p.islands.indexOf(e.id); if (cb.checked && i < 0) p.islands.push(e.id); if (!cb.checked && i >= 0) p.islands.splice(i, 1); save(); });
    card.appendChild(h('label', { class: 'chk', for: 'is-' + p.id + '-' + e.id }, cb, ' ' + (isl ? isl.data.title : e.id + ' (לא נטען)')));
  });

  const rm = h('input', { type: 'checkbox', id: 'rm-' + p.id }); rm.checked = !!p.settings.reduceMotion;
  rm.addEventListener('change', () => { p.settings.reduceMotion = rm.checked; save(); });
  card.appendChild(h('label', { class: 'chk', for: 'rm-' + p.id }, rm, ' פחות אנימציות'));

  // איפוס התקדמות – שתי לחיצות
  const reset = h('button', { type: 'button', class: 'link danger', text: 'איפוס ההתקדמות של הפרופיל' });
  let armed = false;
  reset.addEventListener('click', () => {
    if (!armed) { armed = true; reset.textContent = 'בטוחים? לחיצה נוספת תמחק יהלומים, כוכבים והתקדמות של הפרופיל הזה'; return; }
    const D = store.get(); delete D.progress[p.id]; delete D.history[p.id]; store.save();
    reset.textContent = 'ההתקדמות אופסה'; armed = false;
  });
  card.appendChild(reset);
  card.appendChild(h('p', { class: 'soft small', text: 'יהלומים: ' + prog.gemCount(p.id) + ' · כוכבי אימון: ' + prog.starCount(p.id) }));
  return card;
}

// אי המספרים: לכל מיומנות – רמת התמיכה הנוכחית, הצלחות עצמאיות, והאם הקושי בסדר הפעולות או בחישוב.
const LVL = { learn: 'לומדים יחד', guided: 'מתרגלים עם ג׳רלד', solo: 'לבד' };
function skillsCard(ctx, isl) {
  const card = h('div', { class: 'card' }, h('h2', { text: 'מיומנויות' }),
    h('p', { class: 'soft', text: 'הרמה עולה לבד אחרי הצלחות עצמאיות, ויורדת כשצריך יותר עזרה. "סדר" – בחירת פעולה לא נכונה; "חישוב" – טעות בתוצאה של פעולה.' }));
  const tb = h('table', { class: 'skills' }, h('tr', {}, h('th', { text: 'תחנה' }), h('th', { text: 'רמה' }), h('th', { text: 'עצמאי' }), h('th', { text: 'סדר' }), h('th', { text: 'חישוב' })));
  const seen = {};
  isl.stations.forEach(s => {
    if (!s.skill || seen[s.skill]) return; seen[s.skill] = 1;
    const k = prog.skill(ctx.pid, isl.id, s.skill);
    tb.appendChild(h('tr', {}, h('td', { text: s.title }), h('td', { text: LVL[prog.levelOf(k.sup).level] }), h('td', { text: k.n ? k.ind + '/' + k.n : '–' }),
      h('td', { text: k.order ? String(k.order) : '–' }), h('td', { text: k.calc ? String(k.calc) : '–' })));
  });
  card.appendChild(tb);
  const f = prog.facts(ctx.pid);
  const hard = Object.keys(f).filter(x => f[x].n >= 2 && f[x].ok / f[x].n < 0.7).map(x => x.replace(/^mul:(\d+)x(\d+)$/, '$1×$2').replace(/^div:(\d+):(\d+)$/, '$1:$2'));
  if (hard.length) card.appendChild(h('p', { class: 'soft', text: 'עובדות שעוד דורשות חיזוק: ' + hard.slice(0, 12).join(' · ') }));
  return card;
}

// משחק עצמאי: בלי עריכת פרופילים. סיכום התקדמות, שאלות לחיזוק ואיפוס.
function standalonePanel(main, ctx) {
  const isl = ctx.content.islands[ctx.app.island].data;
  const st = prog.islandState(ctx.pid, isl.id);
  main.appendChild(h('div', { class: 'parents-head' }, h('h1', { text: 'אזור הורים' }), h('button', { class: 'link', type: 'button', text: 'סיום ←', onclick: () => ctx.go('title') })));
  const sum = h('div', { class: 'card' }, h('h2', { text: isl.title }),
    h('p', { text: 'תחנות שהושלמו: ' + st.stationsDone.length + ' מתוך ' + isl.stations.length + (st.trophy ? ' · האתגר הגדול הושלם 🏆' : '') }),
    h('p', { text: 'יהלומים: ' + prog.gemCount(ctx.pid, isl.id) + ' · כוכבי אימון: ' + prog.starCount(ctx.pid) }));
  main.appendChild(sum);
  if (isl.levels) main.appendChild(skillsCard(ctx, isl));
  const weak = prog.weakKeys(ctx.pid, isl.id);
  const wcard = h('div', { class: 'card' }, h('h2', { text: 'שאלות לחיזוק (' + weak.length + ')' }),
    h('p', { class: 'soft', text: 'שאלות שהיה קשה לענות עליהן בלי עזרה. הן חוזרות ראשונות באתגר הגדול.' }));
  const ul = h('ul', { class: 'review' });
  weak.forEach(k => {
    const parts = k.split('/'); const s = isl.stations.filter(x => x.id === parts[0])[0];
    const it = s && s.items.filter(x => x.id === parts[1])[0];
    if (it) ul.appendChild(h('li', {}, h('b', { text: s.title }), h('div', { text: it.type === 'gen' ? 'תרגילים מהתחנה הזאת (המספרים מתחלפים בכל פעם)' : (it.prompt || it.statement || it.sentence || '').replace(/\*\*/g, '') })));
  });
  wcard.appendChild(ul); main.appendChild(wcard);
  const p = ctx.profile();
  const opt = h('div', { class: 'card' });
  const rm = h('input', { type: 'checkbox', id: 'rm-' + p.id }); rm.checked = !!p.settings.reduceMotion;
  rm.addEventListener('change', () => { p.settings.reduceMotion = rm.checked; store.save(); });
  opt.appendChild(h('label', { class: 'chk', for: 'rm-' + p.id }, rm, ' פחות אנימציות'));
  const reset = h('button', { type: 'button', class: 'link danger', id: 'reset', text: 'איפוס כל ההתקדמות במשחק הזה' });
  let armed = false;
  reset.addEventListener('click', () => {
    if (!armed) { armed = true; reset.textContent = 'בטוחים? לחיצה נוספת תמחק את כל ההתקדמות במכשיר הזה'; return; }
    const D = store.get(); delete D.progress[p.id]; delete D.history[p.id]; store.save();
    reset.textContent = 'ההתקדמות אופסה'; armed = false;
  });
  opt.appendChild(reset);
  main.appendChild(opt);
  main.appendChild(h('p', { class: 'soft small', text: 'ההתקדמות נשמרת רק במכשיר הזה. אין הרשמה, ושום מידע לא נשלח לשרת.' }));
}
