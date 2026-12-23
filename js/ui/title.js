// title.js — מסך פתיחה של אי עצמאי (משחק שנפתח בקישור, בלי מפת עולם ובלי פרופילים).
// בוחרים דמות למסע ומצב משחק: מסע מלא או תרגול ממוקד. אין שמות ואין פרטים אישיים.
import { h, img } from './dom.js';
import { snd } from './fx.js';
import * as store from '../core/store.js';
import * as prog from '../core/progress.js';
import { themeOf } from '../core/content.js';
import { applyTheme } from './island.js';
import { AVATARS, avatarImg } from './avatars.js';
import { icon } from './icons.js';

export default {
  render(main, ctx) {
    const p = ctx.profile();
    const isl = ctx.content.islands[ctx.app.island].data;
    const st = prog.islandState(p.id, isl.id);
    const theme = themeOf(ctx.content, isl);
    const wrap = h('div', { class: 'title-screen island-title' }); applyTheme(wrap, theme);
    if (theme.art && theme.art.title) wrap.style.backgroundImage = 'url("' + theme.art.title + '")'; // רקע פתיחה של האי (מצוות העיצוב)
    main.appendChild(wrap);

    wrap.appendChild(h('div', { class: 'logo' },
      img('art/ui/ni-logo-flat.png', 'NI', 'ni-logo'),
      h('h1', { class: 'logo-title', text: isl.title }),
      isl.subtitle ? h('p', { text: isl.subtitle }) : null));

    const fresh = !st.stationsDone.length && !st.session;
    wrap.appendChild(h('div', { class: 'title-guide' },
      img('art/shared/guide-happy.png', '', 'guide big'),
      h('div', { class: 'bubble' }, fresh ? (isl.welcome || 'היי! אני ג׳רלד. בואי נצא יחד למסע!') :
        'איזה כיף שחזרת! ' + st.stationsDone.length + ' מתוך ' + isl.stations.length + ' תחנות כבר מאחורינו.')));

    const dock = theme.art && theme.art.dock; // מזח (nile): הדמויות עומדות עליו בשתי שורות
    const avs = h('div', { class: 'avs pick' + (dock ? ' on-dock' : ''), role: 'radiogroup', 'aria-label': 'הדמות שלך במסע' });
    // קומפוזיציה על המזח: שתי שורות מדורגות (זיגזג). x = מרכז באחוזי רוחב; feet = קו הרגליים באחוזי גובה המזח.
    // השורה הקדמית גדולה (25% מהרוחב), האחורית קטנה יותר (19%) – עומק. אזור הלחיצה = הגוף, לא כל התמונה.
    const SPOT = [
      { x: 14, feet: 68, front: true }, { x: 24.5, feet: 36 }, { x: 35, feet: 68, front: true }, { x: 45.5, feet: 36 },
      { x: 56, feet: 68, front: true }, { x: 66.5, feet: 36 }, { x: 77, feet: 68, front: true }, { x: 87, feet: 36 }];
    // מידות המשטח מהערכה (dockLayout), כדי שהרגליים יעמדו על פני המשטח שבאיור. בלי dockLayout – המידות של המזח הקודם.
    const DL = Object.assign({ stage: 44, artLeft: 6, artWidth: 88, front: 68, back: 36, frontW: 15, frontH: 57, backW: 12.5, backH: 43 }, theme.dockLayout || {});
    if (theme.dockLayout) SPOT.forEach(s => { s.feet = s.front ? DL.front : DL.back; });
    const stage = dock ? h('div', { class: 'dock-stage', style: 'padding-bottom:' + DL.stage + '%' }, h('img', { class: 'dock-art', src: dock, alt: '', 'aria-hidden': 'true',
      style: 'left:' + DL.artLeft + '%;width:' + DL.artWidth + '%' + (DL.artTop !== undefined ? ';top:' + DL.artTop + '%;bottom:auto' : '') })) : null;
    if (dock) avs.appendChild(stage);
    AVATARS.forEach((a, ai) => {
      const b = h('button', { type: 'button', class: 'avb' + (p.avatar === a ? ' on' : ''), role: 'radio', 'aria-checked': p.avatar === a ? 'true' : 'false', 'aria-label': 'דמות ' + a.slice(1) }, avatarImg(a));
      b.addEventListener('click', () => {
        p.avatar = a; store.save(); snd.tap();
        avs.querySelectorAll('.avb').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-checked', 'false'); });
        b.classList.add('on'); b.setAttribute('aria-checked', 'true'); ctx.header();
      });
      if (stage) {
        const sp = SPOT[ai];
        b.className += sp.front ? ' front' : ' back';
        b.setAttribute('style', 'left:' + sp.x + '%;bottom:' + (100 - sp.feet) + '%' + (theme.dockLayout ? ';width:' + (sp.front ? DL.frontW : DL.backW) + '%;height:' + (sp.front ? DL.frontH : DL.backH) + '%' : ''));
        stage.appendChild(b);
      } else avs.appendChild(b);
    });
    wrap.appendChild(h('div', { class: 'pick' }, h('h2', { class: 'pick-h', text: 'מי יוצאת למסע?' }), avs));

    wrap.appendChild(h('div', { class: 'isl-acts' },
      h('button', { class: 'big-btn btn-sun', type: 'button', id: 'mode-journey', onclick: () => { snd.tap(); ctx.go('island', { island: isl.id }); } },
        h('span', { class: 'row-l' }, icon('map'), fresh ? 'יוצאות למסע' : 'ממשיכות במסע'), h('small', { text: isl.trail || 'תחנה אחרי תחנה' })),
      h('button', { class: 'big-btn alt', type: 'button', id: 'mode-practice', onclick: () => { snd.tap(); ctx.go('island', { island: isl.id, practice: true }); } },
        h('span', { class: 'row-l' }, icon('star'), 'תרגול ממוקד'), h('small', { text: 'בוחרים נושא ומתרגלים' }))));

    wrap.appendChild(h('div', { class: 'title-foot' }, h('button', { class: 'pill-link', type: 'button', id: 'parents-link', onclick: () => ctx.go('parents') }, '🔒 להורים')));
  }
};
