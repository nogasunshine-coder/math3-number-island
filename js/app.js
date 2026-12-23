// app.js — נקודת הכניסה: טעינה, כותרת, הודעות שמירה ומעבר בין מסכים.
import * as store from './core/store.js';
import * as prog from './core/progress.js';
import { loadContent } from './core/content.js';
import { h, clear, img } from './ui/dom.js';
import { setMuted, setReduced, snd } from './ui/fx.js';
import { icon } from './ui/icons.js';
import profiles from './ui/profiles.js';
import world from './ui/world.js';
import island from './ui/island.js';
import station from './ui/station.js';
import parents from './ui/parents.js';
import title from './ui/title.js';
import { avatarFace } from './ui/avatars.js';

const SCREENS = { profiles: profiles, world: world, island: island, station: station, parents: parents, title: title };
const main = document.getElementById('app');
const ctx = { content: null, pid: null, app: {}, go: go, header: header, profile: () => prog.profile(ctx.pid) };

function go(name, params) {
  window.scrollTo(0, 0);
  clear(main);
  ctx.screen = name;
  document.body.className = 'screen-' + name;
  applyProfileSettings();
  header();
  SCREENS[name].render(main, ctx, params || {});
  if (ctx.pid && (name === 'world' || name === 'island')) prog.setLocation(ctx.pid, { screen: name, island: (params && params.island) || null });
}

function applyProfileSettings() {
  const p = ctx.pid ? prog.profile(ctx.pid) : null;
  const s = p ? p.settings : { sound: true, reduceMotion: false };
  setMuted(!s.sound); setReduced(s.reduceMotion);
  if (s.reduceMotion) document.body.classList.add('rm'); else document.body.classList.remove('rm');
}

// ----- כותרת -----
const hdr = document.getElementById('hdr');
function header() {
  clear(hdr);
  const p = ctx.pid ? prog.profile(ctx.pid) : null;
  const bar = h('div', { class: 'bar' });
  if (p && ctx.screen !== 'profiles' && ctx.screen !== 'parents' && ctx.screen !== 'title') {
    // HUD: פרופיל פעיל (ימין) · יהלומים · כוכבי אימון · השתקה (שמאל)
    if (ctx.app.standalone) bar.appendChild(h('button', { class: 'chip who', type: 'button', 'aria-label': 'למסך הפתיחה', onclick: () => { snd.tap(); go('title'); } }, avatarFace(p.avatar, 'av'), h('span', { text: 'פתיחה' })));
    else bar.appendChild(h('button', { class: 'chip who', type: 'button', 'aria-label': 'החלפת שחקנית (' + displayName(p) + ')', onclick: () => { snd.tap(); ctx.pid = null; go('profiles'); } },
      avatarFace(p.avatar, 'av'), h('span', { text: displayName(p) })));
    bar.appendChild(h('span', { class: 'sp' }));
    bar.appendChild(h('span', { class: 'chip pill', 'aria-label': 'יהלומים: ' + prog.gemCount(p.id) }, img('art/shared/gem.png', '', 'ci'), h('b', { text: String(prog.gemCount(p.id)) })));
    bar.appendChild(h('span', { class: 'chip pill', 'aria-label': 'כוכבי אימון: ' + prog.starCount(p.id) }, img('art/shared/star.png', '', 'ci'), h('b', { text: String(prog.starCount(p.id)) })));
    const on = p.settings.sound;
    bar.appendChild(h('button', { class: 'chip btn', type: 'button', 'aria-pressed': on ? 'true' : 'false', 'aria-label': on ? 'השתקת צלילים' : 'הפעלת צלילים',
      onclick: () => { p.settings.sound = !p.settings.sound; store.save(); applyProfileSettings(); header(); snd.tap(); } }, icon(on ? 'sound' : 'mute')));
  } else {
    if (!ctx.app.standalone) bar.appendChild(h('span', { class: 'brand', text: 'איי הלמידה' }));
  }
  hdr.appendChild(bar);
}
export function displayName(p) { return p.name && p.name.trim() ? p.name.trim() : 'פרופיל ' + p.slot; }
ctx.displayName = displayName;

// ----- הודעת שמירה -----
const banner = document.getElementById('banner');
function showStatus(ev) {
  clear(banner);
  if (ev.ok) { banner.hidden = true; return; }
  const k = ev.error.kind;
  const msg = k === 'quota' ? 'אין מספיק מקום במכשיר, וההתקדמות האחרונה לא נשמרה. מה שעל המסך עדיין כאן – אל תסגרו את האפליקציה. כדאי לפנות מקום בדפדפן ולנסות שוב.'
    : k === 'unavailable' ? 'הדפדפן לא מאפשר שמירה (אולי מצב גלישה פרטית). אפשר לשחק, אבל ההתקדמות לא תישמר.'
    : k === 'newer' ? ev.error.message
    : k === 'corrupt' ? ev.error.message
    : 'השמירה נכשלה: ' + ev.error.message;
  banner.appendChild(h('span', { text: '⚠️ ' + msg }));
  if (k === 'quota' || k === 'write') banner.appendChild(h('button', { type: 'button', class: 'retry', text: 'לנסות לשמור שוב', onclick: () => store.save() }));
  banner.hidden = false;
}

// ----- התחלה -----
// app.json (לא חובה): { standalone, island, storageKey } – אי אחד שנפתח בקישור, בלי מפת עולם ופרופילים
async function appConfig() {
  try { const r = await fetch('content/app.json', { cache: 'no-cache' }); return r.ok ? await r.json() : {}; } catch (e) { return {}; }
}

(async function start() {
  ctx.app = await appConfig();
  store.configure(ctx.app);
  store.onStatus(showStatus);
  store.load();
  const st = store.status(); if (st.lastError) showStatus({ ok: false, error: st.lastError });
  header();
  try { ctx.content = await loadContent(); }
  catch (e) { main.appendChild(h('div', { class: 'card err', text: 'לא הצלחנו לטעון את התוכן: ' + e.message })); return; }
  if (ctx.app.standalone && ctx.content.islands[ctx.app.island]) {
    ctx.pid = 'p1'; ctx.homeScreen = 'title';
    if (ctx.app.title) document.title = ctx.app.title;
    go('title');
  } else go('profiles');
})();
