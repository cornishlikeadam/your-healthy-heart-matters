// How things move here. Springs you can grab mid-flight, drags that track the finger exactly, throws that keep their speed, and one heartbeat for the whole site.
import { wide } from './type.js';
export const calm = matchMedia('(prefers-reduced-motion:reduce)');
export const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } }, del(k) { try { localStorage.removeItem(k); } catch { /* private window */ } } };
export const el = (t, p = {}, ...kids) => { const n = Object.assign(document.createElement(t), p); n.append(...kids); return n; };
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

/* A spring. `z` is damping (1 settles with no bounce), `r` is response in seconds. Change the target any time and it carries its speed over. */
export class Spring {
  constructor(x, paint, { r = .38, z = 1, rest = .05, done } = {}) { Object.assign(this, { x, to: x, v: 0, paint, r, z, rest, done, id: 0 }); }
  go(to, { v, r, z } = {}) { this.to = to; if (v !== undefined) this.v = v; if (r) this.r = r; if (z) this.z = z; if (calm.matches) { this.set(to); this.done?.(); return this; } if (!this.id) { this.t = performance.now(); this.id = requestAnimationFrame(this.tick); } return this; }
  set(x) { cancelAnimationFrame(this.id); this.id = 0; this.x = this.to = x; this.v = 0; this.paint(x, 0); return this; } // follow a finger, or jump
  tick = now => {
    let dt = Math.min(.064, (now - this.t) / 1000); this.t = now; const w = 2 * Math.PI / this.r;
    while (dt > 0) { const h = Math.min(dt, 1 / 240); this.v += (-w * w * (this.x - this.to) - 2 * this.z * w * this.v) * h; this.x += this.v * h; dt -= h; }
    if (Math.abs(this.x - this.to) < this.rest && Math.abs(this.v) < this.rest * 20) { this.id = 0; this.x = this.to; this.v = 0; this.paint(this.x, 0); return this.done?.(); }
    this.id = requestAnimationFrame(this.tick); this.paint(this.x, this.v);
  };
}
/* Where a throw would come to rest, and how much an edge gives when you pull past it. */
export const project = (v, d = .994) => v / 1000 * d / (1 - d);
export const rubber = (x, lo, hi, dim, c = .55) => { const over = x < lo ? lo - x : x > hi ? x - hi : 0, give = (1 - 1 / (over * c / dim + 1)) * dim; return x < lo ? lo - give : x > hi ? hi + give : x; };

/* A drag. It starts after a few pixels so taps still work, follows 1:1, and reports speed when you let go. */
export function drag(node, { start, move, end, slop = 6, skip = 'input,textarea,select' }) {
  node.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest(skip)) return; const id = e.pointerId, x0 = e.clientX, y0 = e.clientY; let on = false, log = [[e.timeStamp, x0, y0]], ax = 0, ay = 0;
    const mv = m => { if (m.pointerId !== id) return; const dx = m.clientX - x0, dy = m.clientY - y0; log.push([m.timeStamp, m.clientX, m.clientY]); if (log.length > 12) log.shift();
      if (!on) { if (Math.hypot(dx, dy) < slop) return; if (start?.(e, dx, dy) === false) return off(); on = true; ax = dx; ay = dy; try { node.setPointerCapture(id); } catch { /* already let go */ } }
      move(dx - ax, dy - ay, m); };
    const off = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    const up = u => { if (u.pointerId !== id) return; off(); if (!on) return; const old = log.find(l => u.timeStamp - l[0] < 90) || log.at(-1), dt = Math.max(8, u.timeStamp - old[0]) / 1000, still = u.timeStamp - log.at(-1)[0] > 90;
      const stop = c => { c.preventDefault(); c.stopPropagation(); }; node.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => node.removeEventListener('click', stop, true), 0);
      end?.(still ? 0 : (u.clientX - old[1]) / dt, still ? 0 : (u.clientY - old[2]) / dt, u); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
}

/* One heartbeat. Everything that beats listens to this one, so tapping your pulse changes the whole site. */
const heard = new Set(); let rate = clamp(+sessionStorage.getItem('rate') || 60, 35, 200), timer;
export const heart = { get rate() { return rate; }, on(fn) { heard.add(fn); }, set(n) { rate = clamp(Math.round(n), 35, 200); sessionStorage.setItem('rate', rate); clearTimeout(timer); timer = setTimeout(thump, 60000 / rate); } };
function thump() { clearTimeout(timer); if (calm.matches) return; if (!document.hidden) heard.forEach(f => f(performance.now(), 60000 / rate)); timer = setTimeout(thump, 60000 / rate); }
timer = setTimeout(thump, 900); calm.addEventListener('change', thump);

/* Headlines are vessels. Each beat sends a swell through the letters: one gets wider, so its neighbours give way, and the line never changes length. */
const bell = (x, w) => Math.exp(-(x * x) / (w * w)), posters = []; let px = -1e4, py = -1e4, looping = false, beatAt = -1e4, gap = 1000;
export function vessel(node) {
  const lines = [...node.querySelectorAll('.pl')].map(l => { const s0 = parseFloat(l.style.fontStretch), L = [...l.children].map(n => ({ n, c: n.textContent === ' ' ? ' ' : n.textContent, s: s0, near: 0 })); L.forEach(k => { k.b = (wide(k.c, 150) - wide(k.c, 50)) / 100; }); return { l, s0, L, B: L.reduce((a, k) => a + k.b, 0) }; });
  const p = { node, lines, on: false, lub: node.classList.contains('lubdub') }; posters.push(p);
  const place = () => { const r = node.getBoundingClientRect(); p.x = r.left + scrollX; p.y = r.top + scrollY; lines.forEach(q => { q.y = q.l.offsetTop + q.l.offsetHeight / 2; q.w = q.l.offsetWidth; }); };
  new ResizeObserver(place).observe(node); place();
  new IntersectionObserver(([e]) => { p.on = e.isIntersecting; if (p.on) { place(); node.classList.add('in'); if (!looping && !calm.matches) { looping = true; requestAnimationFrame(swell); } } }).observe(node);
}
function swell(now) {
  let any = false; const since = now - beatAt, len = Math.min(gap, 1100);
  for (const p of posters) {
    if (!p.on) continue; any = true;
    p.lines.forEach((q, j) => {
      const n = q.L.length, y = Math.abs(py + scrollY - p.y - q.y), t = (since - j * 70) / len; let sum = 0;
      q.L.forEach((k, i) => {
        const u = (i + .5) / n, x = Math.abs(px + scrollX - p.x - u * q.w), room = clamp((q.s0 - 46) / 45, .2, 1); k.near += (bell(x, 150) * bell(y, 130) - k.near) * .16;
        const g = p.lub ? (i < n / 2 ? bell(since / 1000 - .12, .11) : bell(since / 1000 - .44, .1)) : bell(u - t * 1.9 + .25, .2) + .5 * bell(u - (t - .3) * 1.9 + .25, .16);
        k.g = g; k.want = q.s0 + room * ((p.lub ? 74 : 44) * g + 58 * k.near) + 5 * room * Math.sin(now / 900 + i * 1.1 + j * 2);
      });
      for (let pass = 0; pass < 3; pass++) { sum = 0; for (const k of q.L) sum += k.b * (k.want - q.s0); const c = sum / q.B; for (const k of q.L) k.want = clamp(k.want - c, 50, 150); }
      for (const k of q.L) { k.s = k.want; k.n.style.fontStretch = k.s.toFixed(1) + '%'; k.n.style.transform = `scaleY(${(1 + .07 * Math.min(1, k.g) + .06 * k.near).toFixed(3)})`; }
    });
  }
  looping = any && !calm.matches; if (looping) requestAnimationFrame(swell);
}
heart.on((t, ms) => { beatAt = t; gap = ms; });
addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { px = e.clientX; py = e.clientY; } }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { px = py = -1e4; });
calm.addEventListener('change', () => posters.forEach(p => { p.lines.forEach(q => q.L.forEach(k => { k.n.style.fontStretch = ''; k.n.style.transform = ''; })); if (p.on && !looping && !calm.matches) { looping = true; requestAnimationFrame(swell); } }));
document.querySelectorAll('.poster').forEach(vessel);
