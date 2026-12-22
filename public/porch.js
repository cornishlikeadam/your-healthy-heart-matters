/* The house, the check-in, the breathing guide, and the 2,450 people. */
import { calm, Spring, heart, clamp } from './fluid.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* The house. The camera walks to a room, and the lamp comes on. */
const home = $('.home9');
if (home) {
  const svg = $('.houseart svg', home), said = $('.inside', home), go = $('#roomgo'), link = $('a', go), links = $$('[data-go]', home), rooms = $$('.room', home), phone = matchMedia('(max-width:820px)'), start = said.textContent, FULL = [0, 0, 1340, 760]; let at = null;
  const cam = [...FULL], paint = () => svg.setAttribute('viewBox', cam.map(n => n.toFixed(1)).join(' ')), sp = cam.map((n, i) => new Spring(n, x => { cam[i] = x; paint(); }, { r: .75, z: .92, rest: .2 })), fly = to => to.forEach((n, i) => sp[i].go(n));
  const enter = (id, by) => {
    at = id; const a = links.find(l => l.dataset.go === id); links.forEach(l => l.setAttribute('aria-pressed', l === a)); rooms.forEach(r => r.classList.toggle('here', r.dataset.room === id)); home.classList.toggle('visiting', !!a); go.hidden = !a;
    if (!a) { said.textContent = start; fly(FULL); return; }
    said.textContent = a.dataset.what; link.textContent = a.dataset.words; link.href = a.href; const [x, y, w] = a.dataset.cam.split(' ').map(Number), h = w * 760 / 1340 * 1.18, k = phone.matches ? 1.1 : 1.35, W = w * k, H = Math.max(h, W * 760 / 1340); fly([x - (W - w) / 2, clamp(y - (H - h) / 2, -40, 760 - H + 40), W, H]);
    if (!calm.matches) [said, go].forEach((n, i) => n.animate([{ transform: 'translateY(18px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: i * 90, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'backwards' }));
    if (by === 'pic') a.focus({ preventScroll: true });
  };
  links.forEach(l => { l.setAttribute('role', 'button'); l.onclick = e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); enter(at === l.dataset.go ? null : l.dataset.go); }; l.onkeydown = e => { if (e.key === ' ') { e.preventDefault(); l.click(); } }; l.onpointerenter = () => rooms.find(r => r.dataset.room === l.dataset.go)?.classList.add('look'); l.onpointerleave = () => rooms.forEach(r => r.classList.remove('look')); });
  rooms.forEach(r => { r.onclick = () => enter(at === r.dataset.room ? null : r.dataset.room, 'pic'); }); $('#outside').onclick = () => { const l = links.find(x => x.dataset.go === at); enter(null); l?.focus({ preventScroll: true }); }; home.addEventListener('keydown', e => { if (e.key === 'Escape' && at) $('#outside').click(); });
  // The lamps come on one window at a time as you walk up
  new IntersectionObserver(([e], o) => { home.classList.toggle('awake', e.isIntersecting); if (!e.isIntersecting) return; rooms.forEach((r, i) => setTimeout(() => r.classList.add('lit'), calm.matches ? 0 : 250 + i * 320)); }, { threshold: .25 }).observe(home);
  home.classList.add('on');
}

/* How's your heart today? */
const day = $('.today9');
if (day) {
  const form = $('form', day), moods = $$('.mood', form), ans = $$('[data-mood]', day), breath = $('#breath'), lung = $('.lung svg', day), rings = $$('.lung i', day), say = $('#breathSay'), num = $('#breathN'); let timer = 0, asked = null;
  const show = id => { ans.forEach(a => { const on = a.dataset.mood === id; if (on && a.hidden && !calm.matches) [...a.children].forEach((n, i) => n.animate([{ transform: 'translateY(22px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 440, delay: i * 80, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'backwards' })); a.hidden = !on; }); moods.forEach(m => m.setAttribute('aria-pressed', m.value === id)); };
  form.onsubmit = async e => {
    e.preventDefault(); const b = e.submitter; if (!b) return; stop(); show(b.value); if (!calm.matches) b.firstElementChild.animate([{ transform: 'none' }, { transform: 'scale(.86,.92)', offset: .2 }, { transform: 'scale(1.16)', offset: .5 }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.3,.9,.3,1)' });
    try { const r = await fetch('/today', { method: 'POST', body: new URLSearchParams({ mood: b.value, js: '1' }) }); if (!r.ok) return; const d = await r.json(); moods.forEach(m => { $('[data-count]', m).textContent = d.n[m.value] ? d.n[m.value] + ' today' : ''; }); } catch { /* the answer still shows */ }
  };
  /* Three seconds each: in, hold, out, hold. Two minutes, then it asks how you are. */
  const STEP = [['Breathe in', 1.32], ['Hold', 1.32], ['Breathe out', .74], ['Hold', .74]]; let size = .74;
  function stop() { clearInterval(timer); timer = 0; breath.hidden = true; num.textContent = ''; }
  const to = (s, ms) => { if (calm.matches) return; lung.animate([{ transform: `scale(${size})` }, { transform: `scale(${s})` }], { duration: ms, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'forwards' }); rings.forEach((r, i) => r.animate([{ transform: `scale(${size * (1 + i * .02)})` }, { transform: `scale(${s * (1 + i * .13 * (s > 1 ? 1 : 0))})` }], { duration: ms, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'forwards' })); size = s; };
  $$('[data-breathe]', day).forEach(b => { b.hidden = false; b.onclick = () => {
    asked = b; clearInterval(timer); breath.hidden = false; size = .74; let n = 0; breath.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'center' });
    const tick = () => { const k = Math.floor(n / 3) % 4; if (n >= 120) { stop(); breath.hidden = false; say.textContent = 'That was two minutes. How do you feel now?'; return; } if (n % 3 === 0) { say.textContent = STEP[k][0]; to(STEP[k][1], 3000); } num.textContent = 3 - n % 3; n++; }; tick(); timer = setInterval(tick, 1000); }; });
  $('#breathStop').onclick = () => { stop(); asked?.focus({ preventScroll: true }); };
}

/* One dot for each person she has coached: 2,450 of them. They walk in, make a heart, and beat with the page. */
const cv = $('#dots');
if (cv) {
  const N = 2450, g = cv.getContext('2d'), css = getComputedStyle(document.documentElement), C = ['--apricot', '--pink', '--aqua', '--white'].map(k => css.getPropertyValue(k).trim()), say = $('#dotsay'), btn = $$('[data-dots]'), P = Array.from({ length: N }, (_, i) => ({ i, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, w: Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1 })).map(p => ({ ...p, c: p.w < .5 ? 0 : p.w < .78 ? 1 : 2 }));
  let W = 0, H = 0, R = 3, mode = 'heart', on = false, id = 0, beat = 0, mx = -1e4, my = -1e4, open = [0, 0], born = false;
  const inside = (x, y) => { const a = x * x + y * y - 1; return a * a * a - x * x * y * y * y <= 0; };
  const place = () => {
    const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    if (mode === 'heart') { const S = Math.min(W / 2.5, H / 2.45); let step = S * .06, pts = []; for (let k = 0; k < 24; k++) { pts = []; let row = 0; for (let y = 1.25; y > -1.05; y -= step / S * .87, row++) for (let x = -1.25 + (row % 2) * step / S / 2; x < 1.25; x += step / S) if (inside(x, y)) pts.push([W / 2 + x * S, H * .52 - y * S]); if (Math.abs(pts.length - N - 1) < 12) break; step *= Math.sqrt(pts.length / (N + 1)); } R = step * .36; open = pts[Math.floor(pts.length * .47)]; pts = pts.filter(p => p !== open); P.forEach((p, i) => { const t = pts[Math.floor(i * pts.length / N)]; const dx = t[0] - open[0], dy = t[1] - open[1], d = Math.hypot(dx, dy) || 1, push = Math.max(0, 1 - d / (R * 14)) * R * 4; p.tx = t[0] + dx / d * push; p.ty = t[1] + dy / d * push; p.k = p.c; }); }
    else { const cols = 47, each = Math.ceil(N / cols), sx = W * .94 / cols, sy = Math.min(H * .8 / each, sx); R = Math.min(sx, sy) * .36; P.forEach((p, i) => { const c = i % cols, r = Math.floor(i / cols); p.tx = W * .03 + (c + .5) * sx; p.ty = H * .9 - (r + .5) * sy; p.k = c < 8 ? 1 : 2; }); open = null; }
    if (!born) { born = true; P.forEach(p => { p.x = W * (p.w * 1.4 - .2); p.y = H + 30 + ((p.i * 37) % 97) * 3; }); } wake();
  };
  const draw = now => {
    id = 0; let busy = false; const k = calm.matches ? 1 : 0, b = calm.matches ? 0 : Math.exp(-(((now - beat) / 1000 - .12) ** 2) / .008) + .5 * Math.exp(-(((now - beat) / 1000 - .4) ** 2) / .008), cx = W / 2, cy = H * .5; g.clearRect(0, 0, W, H);
    for (let c = 0; c < 3; c++) { g.fillStyle = C[c]; g.beginPath(); for (const p of P) { if (p.k !== c) continue; if (k) { p.x = p.tx; p.y = p.ty; } else { const wait = .012 + p.w * .012; p.vx = (p.vx + (p.tx - p.x) * wait) * .86; p.vy = (p.vy + (p.ty - p.y) * wait) * .86; const dx = p.x - mx, dy = p.y - my, q = dx * dx + dy * dy; if (q < 4900) { const f = (1 - Math.sqrt(q) / 70) * 2.2; p.vx += dx / 24 * f; p.vy += dy / 24 * f; } p.x += p.vx; p.y += p.vy; if (Math.abs(p.vx) + Math.abs(p.vy) > .03) busy = true; } const s = mode === 'heart' ? 1 + b * .035 : 1, x = cx + (p.x - cx) * s, y = cy + (p.y - cy) * s; g.moveTo(x + R, y); g.arc(x, y, R, 0, 6.283); } g.fill(); }
    if (open) { g.strokeStyle = C[3]; g.lineWidth = Math.max(2.5, R * .8); g.beginPath(); g.arc(open[0], open[1], R * (3 + b * .6), 0, 6.283); g.stroke(); }
    if (on && !calm.matches && (busy || now - beat < 700)) wake();
  };
  const wake = () => { if (!id) id = requestAnimationFrame(draw); }; heart.on(t => { beat = t; if (on) wake(); }); calm.addEventListener('change', wake);
  btn.forEach(x => { x.onclick = () => { mode = x.dataset.dots; btn.forEach(y => y.setAttribute('aria-pressed', y === x)); say.textContent = mode === 'heart' ? '2,450 of them, coached one at a time. The open circle is for you.' : 'The same dots, lined up in 47 columns: one for each year in nursing. Pink is her eight years as a Licensed Practical Nurse. Aqua is the 39 after that as a Registered Nurse.'; cv.setAttribute('aria-label', mode === 'heart' ? '2,450 dots in the shape of a heart, one for each person Veola has coached' : 'The same dots in 47 columns, one for each year in nursing: 8 as an LPN and 39 as an RN'); place(); }; });
  cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; wake(); }); cv.addEventListener('pointerleave', () => { mx = my = -1e4; wake(); });
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !born) place(); if (on) wake(); }, { threshold: .15 }).observe(cv); let was = 0; new ResizeObserver(() => { if (born && cv.clientWidth !== was) { was = cv.clientWidth; place(); } }).observe(cv);
}
