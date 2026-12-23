// fx.js — צלילים (Web Audio, בלי קבצים) וקונפטי. מכבדים השתקה והפחתת תנועה.

let muted = false, reduced = false, ac = null;
export function setMuted(v) { muted = !!v; }
export function setReduced(v) { reduced = !!v; }
export function isReduced() { return reduced || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }

function tone(f, st, d, type, v) {
  try {
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); }
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + st, o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.05);
  } catch (e) { /* אין צליל – לא חוסם משחק */ }
}
export const snd = {
  tap: () => { if (!muted) tone(660, 0, 0.07, 'triangle', 0.06); },
  pop: () => { if (!muted) { tone(784, 0, 0.1); tone(1046, 0.07, 0.14); } },
  ok: () => { if (!muted) [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.08, 0.26)); },
  // צליל עדין לטעות – לא צורם
  soft: () => { if (!muted) { tone(392, 0, 0.16, 'sine', 0.06); tone(349, 0.13, 0.24, 'sine', 0.05); } },
  win: () => { if (!muted) [523, 659, 784, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.11, 0.3)); }
};

let cv = null, cx = null, parts = [], raf = 0;
function ensure() {
  if (cv) return;
  cv = document.createElement('canvas'); cv.className = 'fx-canvas'; cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv); cx = cv.getContext('2d');
}
export function burst(n, oy) {
  if (isReduced()) return;
  ensure(); n = n || 50; cv.width = innerWidth; cv.height = innerHeight;
  const cols = ['#ffd66b', '#2f8f5b', '#7dd3fc', '#fb923c', '#f472b6', '#a78bfa'];
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, sp = 4 + Math.random() * 7; parts.push({ x: innerWidth / 2, y: innerHeight * (oy || 0.45), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 5, r: 5 + Math.random() * 6, c: cols[i % cols.length], life: 80 + Math.random() * 40 }); }
  if (!raf) loop();
}
function loop() {
  cx.clearRect(0, 0, cv.width, cv.height);
  parts = parts.filter(p => p.life-- > 0);
  parts.forEach(p => { p.vy += 0.22; p.x += p.vx; p.y += p.vy; cx.globalAlpha = Math.min(1, p.life / 30); cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, p.r / 2, 0, Math.PI * 2); cx.fill(); });
  cx.globalAlpha = 1;
  raf = parts.length ? requestAnimationFrame(loop) : 0;
  if (!raf) cx.clearRect(0, 0, cv.width, cv.height);
}
export function bigBurst() { burst(80); setTimeout(() => burst(60), 350); }
