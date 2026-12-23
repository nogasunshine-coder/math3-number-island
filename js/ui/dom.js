// dom.js — יצירת אלמנטים בטוחה. טקסט מתוכן תמיד נכנס דרך textContent, אף פעם לא innerHTML.

/** h('button', {class:'x', onclick:fn, 'aria-label':'...'}, child, child...) */
export function h(tag, attrs) {
  const el = document.createElement(tag);
  if (attrs) Object.keys(attrs).forEach(k => {
    const v = attrs[k];
    if (v === undefined || v === null || v === false) return;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'style') el.setAttribute('style', v);
    else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  });
  for (let i = 2; i < arguments.length; i++) add(el, arguments[i]);
  return el;
}
function add(el, c) {
  if (c === undefined || c === null || c === false) return;
  if (Array.isArray(c)) { c.forEach(x => add(el, x)); return; }
  el.appendChild(typeof c === 'object' && c.nodeType ? c : document.createTextNode(String(c)));
}

/**
 * טקסט עשיר מצומצם ובטוח: **מודגש**, ו-{ltr:...} לקטע משמאל לימין (שעות, מספרים, אנגלית).
 * כל השאר מוצג כטקסט רגיל.
 */
export function rich(str) {
  const frag = document.createDocumentFragment();
  const re = /\*\*([^*]+)\*\*|\{ltr:([^}]+)\}/g;
  let last = 0, m;
  str = String(str == null ? '' : str);
  while ((m = re.exec(str))) {
    if (m.index > last) frag.appendChild(document.createTextNode(str.slice(last, m.index)));
    if (m[1] !== undefined) frag.appendChild(h('b', { text: m[1] }));
    else frag.appendChild(h('span', { dir: 'ltr', class: 'ltr', text: m[2] }));
    last = re.lastIndex;
  }
  if (last < str.length) frag.appendChild(document.createTextNode(str.slice(last)));
  return frag;
}

/** תמונה עם fallback: אם הנכס חסר, מוצג עיגול צבעוני במקום (לא נשבר). */
export function img(src, alt, cls) {
  const i = h('img', { src: src, alt: alt || '', class: cls || '', draggable: 'false' });
  i.addEventListener('error', () => { i.classList.add('missing'); i.removeAttribute('src'); });
  return i;
}

export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

export function shake(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

export function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
export function range(n) { const a = []; for (let i = 0; i < n; i++) a.push(i); return a; }
