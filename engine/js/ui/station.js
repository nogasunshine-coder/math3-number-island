// station.js — מסך הסבב: שאלה אחת בכל פעם, רמזים, יהלומים, סבב תיקון וסיום.
// השמירה מתבצעת אחרי כל פעולה, כך שיציאה באמצע מחזירה בדיוק לאותה נקודה.
import { h, img, clear, rich } from './dom.js';
import { snd, burst, bigBurst } from './fx.js';
import * as store from '../core/store.js';
import * as prog from '../core/progress.js';
import { themeOf } from '../core/content.js';
import { current, complete, phaseProgress } from '../core/session.js';
import { activity, outcomeOf } from '../activities/index.js';
import { applyTheme } from './island.js';
import { icon } from './icons.js';
import { generate } from '../core/gen.js';
import { openToolbox } from './toolbox.js';

// ג׳רלד – המלווה המשותף לכל האיים. שלושה מצבים; עד שיגיעו האיורים הייעודיים, שלושת הקבצים זהים.
const GUIDE = { base: 'art/shared/guide.png', happy: 'art/shared/guide-happy.png', hint: 'art/shared/guide-hint.png' };

const LAYER = { pshat: 'פשט', rashi: 'רש״י', midrash: 'מדרש', glossary: 'מילון', class: 'מה שלמדנו בכיתה' };
const PRAISE = ['כל הכבוד! 🌟', 'יופי של תשובה! 🌈', 'נהדר! ממשיכות 🦋', 'איזו חכמה! 💡', 'מושלם! 🌻', 'וואו, ידעת! ⭐'];
const ALMOST = ['כמעט!', 'ניסיון יפה!', 'עוד קצת!', 'את בכיוון!', 'בואי נחשוב יחד.'];
const pick = a => a[Math.floor(Math.random() * a.length)];

export default {
  render(main, ctx, params) {
    const p = ctx.profile();
    const isl = ctx.content.islands[params.island].data;
    const theme = themeOf(ctx.content, isl);
    const ist = prog.islandState(p.id, isl.id);
    const s = ist.session;
    if (!s || s.done) { ctx.go('island', { island: isl.id }); return; }
    const wrap = h('div', { class: 'station-screen' }); applyTheme(wrap, theme);
    main.appendChild(wrap);
    const stObj = s.station ? isl.stations.filter(x => x.id === s.station)[0] : null;
    const title = s.mode === 'finale' ? isl.finale.title : (stObj ? stObj.title : 'אימון: מה שקשה לי');
    showQuestion(ctx, wrap, isl, theme, s, title);
  }
};

function showQuestion(ctx, wrap, isl, theme, s, title) {
  clear(wrap);
  window.scrollTo(0, 0);
  const p = ctx.profile();
  const e = current(s);
  materialize(p, isl, e);
  const act = activity(e.item.type);
  if (!e.state) { e.state = act.init(e.item); store.save(); } // סדר האפשרויות נקבע פעם אחת ונשמר
  const skillKey = e.item.skill;

  // --- ראש: חזרה, כותרת והתקדמות ---
  const pp = phaseProgress(s);
  const slots = h('div', { class: 'slots', 'aria-label': 'שאלה ' + (pp.index + 1) + ' מתוך ' + pp.total });
  for (let i = 0; i < pp.total; i++) slots.appendChild(img(i < pp.index ? 'art/shared/gem.png' : 'art/shared/gem-empty.svg', '', 'slot' + (i === pp.index ? ' now' : '')));
  wrap.appendChild(h('div', { class: 'task-top' },
    h('button', { class: 'round-btn back', type: 'button', 'aria-label': 'חזרה למפה', onclick: () => { snd.tap(); ctx.go('island', { island: isl.id }); } }, icon('back')),
    h('div', { class: 'plaque' }, h('b', { text: title }),
      h('small', { text: (s.mode === 'practice' ? 'אימון · ' : '') + (s.phase === 'fix' ? 'סבב תיקון · ' : '') + 'שאלה ' + (pp.index + 1) + ' מתוך ' + pp.total })),
    isl.toolbox ? h('button', { class: 'round-btn tb-btn', type: 'button', 'aria-label': 'ארגז הכלים', onclick: () => { snd.tap(); openToolbox(isl, skillKey); } }, '🧰')
      : h('span', { class: 'round-btn', style: 'visibility:hidden', 'aria-hidden': 'true' })));
  wrap.appendChild(slots);

  // --- לוח המשימה: מדריכה + בועה, וכרטיס הפעילות ---
  const bubble = h('div', { class: 'bubble', 'aria-live': 'polite' }, h('span', { text: act.kindLabel }));
  const guide = img(GUIDE.base, '', 'guide');
  const card = h('div', { class: 'card' + (e.item.needsReview ? ' review' : '') });
  const fb = h('div', { class: 'fb' });
  if (e.item.layer && LAYER[e.item.layer]) card.appendChild(h('div', { class: 'layer-tag', text: LAYER[e.item.layer] }));
  wrap.appendChild(h('div', { class: 'board' }, h('div', { class: 'board-head' }, guide, bubble), card));
  wrap.appendChild(fb);

  const setBubble = (node, cls) => { clear(bubble); bubble.className = 'bubble' + (cls ? ' ' + cls : ''); bubble.appendChild(node); };

  const api = {
    wrong(hint) {
      snd.soft(); store.save();
      const frag = document.createDocumentFragment();
      frag.appendChild(h('b', { text: pick(ALMOST) + ' ' }));
      frag.appendChild(rich(hint));
      setBubble(frag, 'hint');
      guide.setAttribute('src', GUIDE.hint);
      guide.classList.remove('wig'); void guide.offsetWidth; guide.classList.add('wig');
    },
    progress() { snd.pop(); store.save(); },
    say(text) { setBubble(rich(text), ''); guide.setAttribute('src', GUIDE.base); store.save(); },
    changed() { store.save(); },
    solved() { onSolved(); }
  };

  function onSolved() {
    const outcome = outcomeOf(e.state);
    let newGem = false;
    if (!e.recorded) {
      e.recorded = true;
      if (s.mode === 'adventure' && !e.follow) { newGem = prog.awardGem(p.id, isl.id, e.key); if (newGem) s.newGems++; }
      prog.markSeen(p.id, isl.id, e.key);
      const rec = { q: isl.id + '/' + e.key, t: new Date().toISOString(), mode: s.mode, pass: e.pass, outcome: outcome, wrongs: e.state.wrongs || 0 };
      if (skillKey) { rec.skill = skillKey; rec.lvl = e.item.level; if (e.state.orderErrs) rec.order = e.state.orderErrs; if (e.state.calcErrs) rec.calc = e.state.calcErrs; }
      prog.recordAttempt(p.id, rec);
      if (skillKey) prog.updateSkill(p.id, isl.id, skillKey, outcome, e.state);
      (e.state.facts || []).forEach(f => prog.recordFact(p.id, f.k, f.ok));
      if (e.state.follow && s.phase === 'main' && s.mode !== 'finale') e.followSpec = { id: e.key.split('/')[1] + '-f', type: 'gen', gen: 'fact', opts: e.state.follow, skill: skillKey };
      e.newGem = newGem;
    }
    store.save();
    snd.ok(); burst(14, 0.12); // נצנוץ קטן ליד שורת היהלומים – לא מעל השאלה
    ctx.header();
    showSolved();
  }

  function showSolved() {
    setBubble(document.createTextNode(pick(PRAISE)), 'yay');
    guide.setAttribute('src', GUIDE.happy);
    clear(fb);
    const box = h('div', { class: 'good', role: 'status' });
    if (e.newGem) box.appendChild(h('div', { class: 'gem-won' }, img('art/shared/gem.png', '', 'gem-pop'), h('span', { text: 'יהלום חדש!' })));
    else box.appendChild(h('div', { class: 'gem-won' }, h('span', { text: s.mode === 'adventure' ? 'נכון! ✓' : 'נכון! ✓ (אימון)' })));
    if (e.item.explain) box.appendChild(h('p', { class: 'x' }, rich(e.item.gen && !/[\u0590-\u05FF]/.test(e.item.explain) && e.item.explain.indexOf('{ltr:') < 0 ? '{ltr:' + e.item.explain + '}' : e.item.explain)));
    const last = s.i + 1 >= s.queue.length;
    box.appendChild(h('button', { class: 'next', type: 'button', onclick: next }, last && !(s.mode !== 'finale' && s.phase === 'main' && hasMissedAfter()) ? 'לסיום' : 'לשאלה הבאה', h('span', { class: 'ic-gap' }), icon('back', 'flip')));
    fb.appendChild(box);
    const nb = box.querySelector('.next'); if (nb) nb.focus();
  }
  function hasMissedAfter() { return s.missed.length > 0 || outcomeOf(e.state) !== 'independent'; }

  function next() {
    snd.tap();
    const fx = complete(s, outcomeOf(e.state));
    fx.weakAdd.filter(k => k.indexOf('~') < 0).forEach(k => prog.addWeak(p.id, isl.id, k));
    fx.weakRemove.forEach(k => prog.removeWeak(p.id, isl.id, k));
    if (fx.finished) { finish(ctx, wrap, isl, s); return; }
    store.save();
    if (fx.enteredFix) { fixIntro(); return; }
    showQuestion(ctx, wrap, isl, theme, s, title);
  }
  function fixIntro() {
    clear(wrap);
    const n = s.queue.filter(q => q.pass === 2).length;
    wrap.appendChild(h('div', { class: 'card end' },
      img(GUIDE.base, '', 'guide big'),
      h('div', { class: 'ribbon' }, h('h2', { text: 'בואי נתקן יחד את מה שהתפספס!' })),
      h('p', { text: 'נחזור פעם אחת על ' + (n === 1 ? 'שאלה אחת' : n + ' שאלות') + (s.queue.some(q => q.spec) ? ' – עם מספרים חדשים' : '') + ', ואז התחנה תושלם.' }),
      h('button', { class: 'next', type: 'button', onclick: () => { snd.tap(); showQuestion(ctx, wrap, isl, theme, s, title); } }, 'יאללה')));
  }
  act.render(card, e.item, e.state, api);
  if (e.state.solved) showSolved(); // חזרה אחרי יציאה – השאלה כבר נפתרה, ממתינים ל"הבאה"
}

/** שאלה מסוג gen נוצרת רק כשמגיעים אליה – כך רמת התמיכה מתעדכנת תוך כדי סבב. המפרט נשמר לסבב התיקון. */
function materialize(p, isl, e) {
  if (e.item.type !== 'gen') return;
  const st = isl.stations.filter(x => x.id === e.station)[0];
  const key = e.item.skill || (st && st.skill) || e.item.gen;
  if (!e.spec && !e.follow) e.spec = e.item;
  const it = generate(e.item, Math.random);
  it.skill = key;
  const lv = prog.levelOf(prog.skill(p.id, isl.id, key).sup);
  it.level = e.follow ? 'guided' : lv.level; it.vis = e.follow ? true : lv.vis;
  e.item = it; store.save();
}

function finish(ctx, wrap, isl, s) {
  const p = ctx.profile();
  const ist = prog.islandState(p.id, isl.id);
  const theme = themeOf(ctx.content, isl);
  const happy = GUIDE.happy;
  let title, text, where = null, main = 'art/shared/medal.png', side = null, badge = null, gems = 0;
  const weakLeft = Object.keys(s.results).filter(k => { const r = s.results[k]; return r[r.length - 1] !== 'independent'; }).length;
  if (s.mode === 'adventure') {
    prog.markStationDone(p.id, isl.id, s.station);
    const st = isl.stations.filter(x => x.id === s.station)[0];
    title = 'התחנה הושלמה!';
    text = s.newGems ? 'אספת ' + s.newGems + ' יהלומים חדשים' : 'כל היהלומים של התחנה כבר אצלך';
    where = st.title;
    gems = s.newGems; side = happy;
    if (st.badge) badge = st.badge;
  } else if (s.mode === 'finale') {
    ist.finaleDone = true; ist.trophy = true;
    title = 'פתחת את האוצר!';
    text = 'השלמת את כל השביל של ' + isl.title + '. איזו הרפתקה!';
    main = 'art/shared/chest-open.png'; side = happy;
    if (isl.finale.badge) badge = isl.finale.badge;
  } else {
    const got = prog.awardPracticeStar(p.id, isl.id, s.id);
    title = 'סבב האימון הושלם!';
    text = got ? 'קיבלת כוכב אימון' : 'כל הכבוד על התרגול!';
    main = 'art/shared/star.png'; side = happy;
  }
  s.done = true; ist.session = null;
  store.save();
  ctx.header();
  snd.win(); if (s.mode === 'practice') burst(); else bigBurst();
  clear(wrap); window.scrollTo(0, 0);
  const row = h('div', { class: 'gem-row', 'aria-hidden': 'true' });
  for (let i = 0; i < Math.min(gems, 12); i++) { const g = img('art/shared/gem.png', ''); g.setAttribute('style', 'animation-delay:' + (0.15 + i * 0.08) + 's;-webkit-animation-delay:' + (0.15 + i * 0.08) + 's'); row.appendChild(g); }
  wrap.appendChild(h('div', { class: 'card end celebrate', role: 'status' },
    h('div', { class: 'celebrate-stage' }, img('art/ui/celebration.png', '', 'sparkle'), img(main, '', 'end-art'), side ? img(side, '', 'side r') : null,
      s.mode === 'finale' ? img('art/shared/trophy.png', '', 'side l') : null),
    h('div', { class: 'ribbon' }, h('h2', { text: title })),
    where ? h('div', { class: 'where', text: where }) : null,
    h('p', { text: text }),
    gems ? row : null,
    badge ? h('div', { class: 'badge' }, img(s.mode === 'finale' ? 'art/shared/trophy.png' : 'art/shared/medal.png', ''), h('span', { text: badge })) : null,
    weakLeft && s.mode !== 'finale' ? h('p', { class: 'soft', text: 'כמה שאלות נשמרו לחיזוק. הן יחזרו באתגר המסכם ובמצב אימון.' }) : null,
    h('button', { class: 'next', type: 'button', onclick: () => { snd.tap(); ctx.go('island', { island: isl.id }); } }, icon('map'), h('span', { class: 'ic-gap' }), 'חזרה למפת האי')));
}
