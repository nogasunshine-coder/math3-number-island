// mathui.js — רכיבים משותפים לאי המספרים: מקלדת מספרים לילדים, תרגיל משמאל לימין, ואיורי עזר (SVG).
// כל התרגילים מוצגים בכיוון LTR בתוך ממשק RTL. אין innerHTML – רק יצירת אלמנטים.
import { h } from './dom.js';
import { SHOW } from '../core/expr.js';

const NS = 'http://www.w3.org/2000/svg';
function s(tag, attrs, kids) {
  const el = document.createElementNS(NS, tag);
  Object.keys(attrs || {}).forEach(k => el.setAttribute(k, attrs[k]));
  (kids || []).forEach(c => { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
  return el;
}
function svg(w, hgt, kids, label) {
  const el = s('svg', { viewBox: '0 0 ' + w + ' ' + hgt, class: 'vis-svg', role: 'img', direction: 'ltr', 'aria-label': label || '' }, kids);
  el.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  return el;
}

/** אסימון אחד לתצוגה */
export function tok(x) {
  if (typeof x === 'number') return h('span', { class: 'tk n', text: String(x) });
  if (x === '?') return h('span', { class: 'tk q', text: '▢' });
  return h('span', { class: 'tk op' + (x === '=' ? ' eq' : ''), text: SHOW[x] || x });
}
/** שורת תרגיל LTR. opts.slot – אלמנט שמחליף את '?' */
export function expr(t, opts) {
  opts = opts || {};
  const row = h('div', { class: 'expr' + (opts.cls ? ' ' + opts.cls : ''), dir: 'ltr' });
  t.forEach(x => row.appendChild(x === '?' && opts.slot ? opts.slot : tok(x)));
  return row;
}
export const say = t => t.map(x => (typeof x === 'number' ? x : SHOW[x] || x)).join(' ');

// ---------- מקלדת מספרים ----------
// מקלדת אחת פעילה בכל רגע; גם מקלדת פיזית עובדת (ספרות, Backspace, Enter).
let active = null;
if (typeof document !== 'undefined') document.addEventListener('keydown', e => {
  if (!active || !active.el.isConnected) return;
  const k = e.key;
  if (/^[0-9]$/.test(k)) { active.press(k); e.preventDefault(); }
  else if (k === 'Backspace') { active.press('del'); e.preventDefault(); }
  else if (k === 'Enter') { active.press('ok'); e.preventDefault(); }
  else if (active.ops && ['+', '-', '*', '/', 'x', ':'].indexOf(k) >= 0) { active.press(k === 'x' ? '*' : k === ':' ? '/' : k); e.preventDefault(); }
});

/**
 * numpad({ box, onOk(valueString), max, ops:false, okLabel })
 * box – האלמנט שמציג את מה שהוקלד (נכתב ב-textContent).
 * מחזיר { el, value(), set(v), focus() }.
 */
export function numpad(o) {
  let v = '';
  const max = o.max || 3;
  const paint = () => { if (o.box) { o.box.textContent = v || ' '; o.box.classList.toggle('typing', !!v); } if (o.onChange) o.onChange(v); };
  const api = {
    el: null, ops: !!o.ops,
    value: () => v,
    set(x) { v = String(x == null ? '' : x); paint(); },
    focus() { active = api; },
    press(k) {
      if (k === 'del') { if (o.ops && o.onDel) { o.onDel(); return; } v = v.slice(0, -1); paint(); return; }
      if (k === 'ok') { if (o.onOk) o.onOk(v); return; }
      if (/^[0-9]$/.test(k)) {
        if (o.ops && o.onKey) { o.onKey(k); return; }
        if (v.length >= max) return; if (v === '0') v = ''; v += k; paint(); return;
      }
      if (o.ops && o.onKey) o.onKey(k);
    }
  };
  const key = (k, label, cls, aria) => h('button', { class: 'key' + (cls ? ' ' + cls : ''), type: 'button', 'aria-label': aria || label, text: label,
    onclick: () => { api.focus(); api.press(k); } });
  const keys = h('div', { class: 'keys' + (o.ops ? ' with-ops' : ''), dir: 'ltr' });
  ['7', '8', '9', '4', '5', '6', '1', '2', '3'].forEach(d => keys.appendChild(key(d, d)));
  keys.appendChild(key('del', '⌫', 'fn', 'מחיקה'));
  keys.appendChild(key('0', '0'));
  keys.appendChild(key('ok', o.okLabel || '✓', 'ok', 'בדיקה'));
  if (o.ops) {
    const col = h('div', { class: 'opkeys', dir: 'ltr' });
    [['+', '+'], ['-', '−'], ['*', '×'], ['/', ':']].forEach(p => col.appendChild(key(p[0], p[1], 'opk', p[1])));
    api.el = h('div', { class: 'numpad' }, h('div', { class: 'pad-row', dir: 'ltr' }, keys, col));
  } else api.el = h('div', { class: 'numpad' }, keys);
  paint(); api.focus();
  return api;
}

// ---------- איורי עזר ----------
export function visual(v) {
  if (!v) return null;
  if (v.kind === 'line') return numberLine(v.start, v.jumps);
  if (v.kind === 'blocks') return blocks(v.nums);
  if (v.kind === 'array') return arrayDots(v.rows, v.cols, v.split, v.vertical);
  if (v.kind === 'triangle') return triangle(v.nums);
  return null;
}

/** קו מספרים עם קפיצות: start ואחריו קפיצות (+ קדימה, − אחורה) */
export function numberLine(start, jumps) {
  const pts = [start]; jumps.forEach(j => pts.push(pts[pts.length - 1] + j));
  let lo = Math.min.apply(null, pts), hi = Math.max.apply(null, pts);
  lo = Math.max(0, Math.floor(lo / 10) * 10 - (lo % 10 === 0 ? 0 : 0)); hi = Math.ceil(hi / 10) * 10; if (hi === lo) hi = lo + 10;
  const W = 340, X0 = 16, X1 = W - 16, Y = 92;
  const x = n => X0 + (n - lo) * (X1 - X0) / (hi - lo);
  const kids = [s('line', { x1: X0, y1: Y, x2: X1, y2: Y, class: 'nl-axis' })];
  for (let n = lo; n <= hi; n++) {
    const ten = n % 10 === 0;
    if (!ten && hi - lo > 40) continue;
    kids.push(s('line', { x1: x(n), y1: Y - (ten ? 8 : 4), x2: x(n), y2: Y + (ten ? 8 : 4), class: 'nl-tick' + (ten ? ' ten' : '') }));
    if (ten) kids.push(s('text', { x: x(n), y: Y + 24, class: 'nl-lab ten' }, [String(n)]));
  }
  for (let i = 0; i < jumps.length; i++) {
    const a = x(pts[i]), b = x(pts[i + 1]), up = jumps[i] > 0, mid = (a + b) / 2, hgt = Math.min(58, 18 + Math.abs(b - a) * 0.35);
    const yb = up ? Y : Y; const cy = up ? Y - hgt : Y - hgt * 0.75;
    kids.push(s('path', { d: 'M' + a + ',' + yb + ' Q' + mid + ',' + (cy - 8) + ' ' + b + ',' + yb, class: 'nl-jump ' + (up ? 'fw' : 'bw') + ' j' + i }));
    kids.push(s('text', { x: mid, y: cy - 10, class: 'nl-jl ' + (up ? 'fw' : 'bw') }, [(up ? '+' : '−') + Math.abs(jumps[i])]));
  }
  pts.forEach((p, i) => {
    kids.push(s('circle', { cx: x(p), cy: Y, r: i === 0 || i === pts.length - 1 ? 6 : 4.5, class: 'nl-pt' + (i === pts.length - 1 ? ' end' : '') }));
    if (p % 10 !== 0 || i === 0) kids.push(s('text', { x: x(p), y: Y + 24 + (p % 10 === 0 ? 0 : 0), class: 'nl-lab' + (i === pts.length - 1 ? ' end' : '') }, [String(p)]));
  });
  return svg(W, 128, kids, 'קו מספרים: מ־' + start + ' ' + jumps.map(j => (j > 0 ? 'קדימה ' : 'אחורה ') + Math.abs(j)).join(', '));
}

/** בלוקים של עשרות ויחידות */
export function blocks(nums) {
  const kids = []; let X = 6; const H = 112;
  nums.forEach((n, ni) => {
    const T = Math.floor(n / 10), O = n % 10;
    for (let t = 0; t < T; t++) { kids.push(s('rect', { x: X, y: 8, width: 10, height: 80, rx: 2, class: 'blk ten c' + ni })); for (let k = 1; k < 10; k++) kids.push(s('line', { x1: X, y1: 8 + k * 8, x2: X + 10, y2: 8 + k * 8, class: 'blk-l' })); X += 13; }
    X += 4;
    for (let o = 0; o < O; o++) kids.push(s('rect', { x: X + (o % 2) * 11, y: 80 - Math.floor(o / 2) * 11, width: 9, height: 9, rx: 1.5, class: 'blk one c' + ni }));
    X += O ? 26 : 0;
    kids.push(s('text', { x: X - (O ? 26 : 4) - (T * 13) / 2, y: 106, class: 'blk-lab' }, [T + ' עשרות, ' + O + ' יחידות']));
    X += 22;
  });
  return svg(Math.max(160, X), H, kids, nums.map(n => n + ' = ' + Math.floor(n / 10) + ' עשרות ו־' + (n % 10) + ' יחידות').join('. '));
}

/** מערך נקודות: rows שורות של cols. split – קו חלוקה (אחרי שורה, או אחרי עמודה כש-vertical); split>rows: שורות "רפאים" */
export function arrayDots(rows, cols, split, vertical) {
  const R = Math.max(rows, !vertical && split > rows ? split : 0), C = cols;
  const cell = Math.max(9, Math.min(26, Math.floor(300 / Math.max(C, 1)), Math.floor(240 / Math.max(R, 1))));
  const r = cell * 0.36, W = C * cell + 16, Hh = R * cell + 16, kids = [];
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
    const ghost = i >= rows;
    const part = vertical ? (split && j >= split ? 'b' : 'a') : (split && i >= split ? 'b' : 'a');
    kids.push(s('circle', { cx: 8 + j * cell + cell / 2, cy: 8 + i * cell + cell / 2, r: r, class: 'dot ' + part + (ghost ? ' ghost' : '') }));
  }
  if (split && !vertical && split < R) kids.push(s('line', { x1: 4, y1: 8 + split * cell, x2: W - 4, y2: 8 + split * cell, class: 'split' }));
  if (split && vertical && split < C) kids.push(s('line', { x1: 8 + split * cell, y1: 4, x2: 8 + split * cell, y2: Hh - 4, class: 'split' }));
  return svg(W, Hh, kids, rows + ' שורות של ' + cols);
}

export function triangle(n) {
  const kids = [s('path', { d: 'M100,10 L190,150 L10,150 Z', class: 'tri' }),
    s('text', { x: 100, y: 58, class: 'tri-top' }, [String(n[2])]),
    s('text', { x: 52, y: 136, class: 'tri-n' }, [String(n[0])]),
    s('text', { x: 148, y: 136, class: 'tri-n' }, [String(n[1])]),
    s('text', { x: 100, y: 136, class: 'tri-op' }, ['× :'])];
  return svg(200, 160, kids, 'משפחה: ' + n[0] + ', ' + n[1] + ', ' + n[2]);
}

// ---------- תמונות שוק: מטבעות וקופסאות (ממלאי מקום עד האיורים) ----------
const ITEM = { egg: 'ביצים', bottle: 'בקבוקים', ball: 'כדורים' };
export function scene(sc, small) {
  const box = h('div', { class: 'scene' + (small ? ' small' : ''), role: 'img', 'aria-label': sceneLabel(sc) });
  if (sc.kind === 'coins') {
    sc.coins.forEach(c => {
      const grp = h('div', { class: 'coin-grp' });
      for (let i = 0; i < c.c; i++) grp.appendChild(h('span', { class: 'coin v' + c.v, text: String(c.v) }));
      box.appendChild(grp);
    });
    return box;
  }
  const mk = (n, cap) => {
    const b = h('div', { class: 'pack ' + sc.item + (cap > 6 ? ' wide' : '') });
    for (let i = 0; i < cap; i++) b.appendChild(h('span', { class: 'it' + (i < n ? '' : ' empty') }));
    return b;
  };
  for (let i = 0; i < sc.boxes; i++) box.appendChild(mk(sc.size, sc.size));
  if (sc.part) box.appendChild(mk(sc.part, sc.size));
  if (sc.singles) { const g = h('div', { class: 'loose ' + sc.item }); for (let i = 0; i < sc.singles; i++) g.appendChild(h('span', { class: 'it' })); if (sc.singlesFirst) box.insertBefore(g, box.firstChild); else box.appendChild(g); }
  return box;
}
export function sceneLabel(sc) {
  if (sc.kind === 'coins') return sc.coins.map(c => c.c + ' מטבעות של ' + c.v).join(', ');
  return sc.boxes + ' קופסאות מלאות, בכל אחת ' + sc.size + ' ' + ITEM[sc.item] + (sc.part ? ', ועוד קופסה עם ' + sc.part : '') + (sc.singles ? ', ועוד ' + sc.singles + ' בנפרד' : '');
}
