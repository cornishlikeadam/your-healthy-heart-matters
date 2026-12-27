import { Spring, drag, project, rubber, heart as pulse, calm, store, el, clamp } from './fluid.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const press = (list, on) => list.forEach(b => b.setAttribute('aria-pressed', b === on));

/* A form's button waits until its required boxes are filled, and says why when it can't. */
$$('form').forEach(f => {
  const btn = f.querySelector('button.go, button[type="submit"]'), req = [...f.querySelectorAll('[required]')];
  if (!btn || !req.length || f.closest('#dock')) return;
  const upd = () => { btn.disabled = !req.every(i => i.value.trim() && i.checkValidity()); };
  req.forEach(i => { i.addEventListener('input', upd); i.addEventListener('change', upd); });
  upd();
});

/* The heart at the top. Tap along with your own pulse and the whole site beats at your rate. Pull it and it springs back. */
const beating = $('.beat');
if (beating) {
  const tap = $('#tap'), out = $('#bpm'), tube = $('.scope .tube'), spark = $('.spark'), pull = $('.pull'), svg = pull.ownerSVGElement; let taps = [], x = 0, y = 0, vx = 0, vy = 0;
  const thump = (t, ms) => {
    beating.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)', offset: .14 }, { transform: 'scale(.98)', offset: .3 }, { transform: 'scale(1.07)', offset: .44 }, { transform: 'scale(1)' }], { duration: Math.min(ms, 900), easing: 'ease-out' });
    spark.animate([{ strokeDashoffset: .05, opacity: 1 }, { strokeDashoffset: -.95, opacity: 1 }], { duration: Math.min(ms * .95, 1000), easing: 'cubic-bezier(.3,0,.4,1)' });
  };
  pulse.on(thump); if (!calm.matches) tube.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1500, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'backwards' });
  // It stretches the way it's travelling, like something soft
  const paint = () => { const sp = Math.min(.22, Math.hypot(vx, vy) / 9000), a = Math.atan2(vy, vx) * 57.3, k = svg.clientWidth / 460; pull.style.transform = `translate(${x / k}px,${y / k}px) rotate(${a}deg) scale(${1 + sp},${1 - sp}) rotate(${-a}deg)`; tap.style.transform = `translate(${x}px,${y}px)`; };
  const sx = new Spring(0, (n, v) => { x = n; vx = v; paint(); }, { r: .5, z: .38 }), sy = new Spring(0, (n, v) => { y = n; vy = v; paint(); }, { r: .5, z: .38 }); let gx = 0, gy = 0;
  drag(tap, { start: () => { gx = sx.x; gy = sy.x; tap.classList.add('held'); }, move: (dx, dy) => { const r = svg.clientWidth * .3; sx.set(rubber(gx + dx, 0, 0, r, .9)); sy.set(rubber(gy + dy, 0, 0, r, .9)); }, end: (a, b) => { tap.classList.remove('held'); sx.go(0, { v: a }); sy.go(0, { v: b }); } });
  tap.onclick = e => {
    const now = e.timeStamp; if (taps.length && now - taps.at(-1) > 2600) taps = []; if (taps.length && now - taps.at(-1) < 230) return; taps.push(now); taps = taps.slice(-13);
    if (!calm.matches) beating.animate([{ transform: 'scale(.93)' }, { transform: 'scale(1.06)', offset: .5 }, { transform: 'scale(1)' }], 240);
    if (taps.length < 6) { out.textContent = `Keep tapping. ${6 - taps.length} more, one per beat.`; return; }
    const gaps = taps.slice(1).map((t, i) => t - taps[i]).sort((a, b) => a - b), rate = Math.round(60000 / gaps[gaps.length >> 1]);
    if (rate < 40 || rate > 180) { out.textContent = `About ${rate} a minute. That count is hard to believe. Rest a moment, then tap each beat again.`; $('span', tap).textContent = 'Tap your pulse'; return; }
    pulse.set(rate); $('span', tap).textContent = rate + ' a minute';
    out.textContent = `A rough count: ${rate} a minute. Not a medical reading. Resting, 60 to 100 is usual for most adults (NHLBI). Tap again to redo.`;
  };
}

/* Lub, dub. The sound is made here, no recording. */
const hear = $('#hear');
if (hear) {
  let ctx, on = false; const knock = (at, hz, len, vol) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(hz, at); o.frequency.exponentialRampToValueAtTime(hz * .55, at + len); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + .012); g.gain.exponentialRampToValueAtTime(.0001, at + len); o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + len); };
  const lubdub = () => { if (!on) return; const t = ctx.currentTime + .08; knock(t, 105, .17, .9); knock(t + .32, 150, .12, .65); };
  const stop = () => { on = false; hear.textContent = 'Hear it'; hear.setAttribute('aria-pressed', false); };
  hear.onclick = () => { if (on) return stop(); ctx ??= new AudioContext(); ctx.resume(); on = true; hear.textContent = 'Quiet'; hear.setAttribute('aria-pressed', true); lubdub(); };
  pulse.on(lubdub); new IntersectionObserver(([e]) => { if (!e.isIntersecting && on) stop(); }).observe(hear.closest('section'));
}

/* The line. It leaves the hero, swings past each section and ends at the call form. Blood cells run down it the whole time, faster when you scroll. */
const line = $('#line');
if (line) {
  const run = line.parentElement, [back, front, blip] = $$('path', line), box = $('.cells', line), N = 46; let len = 1, at = 0, pts = [], seen = false, raf = 0, last = 0, rush = 0, sy = scrollY, H = 1;
  const cells = Array.from({ length: N }, (_, i) => { const n = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse'); n.setAttribute('class', i % 3 ? 'a' : 'p'); box.append(n); return { n, d: (i * .6180339) % 1, side: ((i * .7548777) % 1 - .5) * 2, s: .8 + (i % 5) * .11, turn: i }; });
  const route = () => {
    const W = run.clientWidth; H = run.clientHeight; line.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const slim = W <= 820, stops = [[W * (slim ? .5 : .83), -20], ...$$('.r', run).map(r => { const a = +r.dataset.at; return [W * (slim ? (a > .5 ? .92 : .08) : a), r.offsetTop + r.offsetHeight / 2]; }), [W * .5, H + 20]];
    let d = `M${stops[0]}`; for (let i = 1; i < stops.length; i++) { const [x0, y0] = stops[i - 1], [x1, y1] = stops[i], m = (y1 - y0) * .5; d += `C${x0} ${y0 + m} ${x1} ${y1 - m} ${x1} ${y1}`; }
    [back, front, blip].forEach(p => p.setAttribute('d', d)); len = back.getTotalLength(); front.style.strokeDasharray = `${len} ${len}`; blip.style.strokeDasharray = `46 ${len}`;
    pts = Array.from({ length: 501 }, (_, i) => back.getPointAtLength(len * i / 500)); paint(); if (calm.matches) flow(0);
  };
  const paint = () => { const b = run.getBoundingClientRect(); at = calm.matches ? 1 : clamp((innerHeight * .62 - b.top) / b.height, 0, 1); front.style.strokeDashoffset = len * (1 - at); blip.style.strokeDashoffset = -len * at + 46; blip.style.opacity = at > 0 && at < 1 ? 1 : 0; };
  const flow = dt => { const half = front.getBoundingClientRect().width ? parseFloat(getComputedStyle(front).strokeWidth) / 2 : 9; for (const c of cells) { c.d = (c.d + dt * (90 + rush) * (1.15 - Math.abs(c.side) * .4) / len) % 1; const f = c.d * 500, i = Math.min(499, f | 0), a = pts[i], b = pts[i + 1], k = f - i, dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy) || 1, r = half * .46 * c.s, o = c.side * (half - r * 1.5); c.turn += dt * 2.4; c.n.setAttribute('rx', r * 1.5); c.n.setAttribute('ry', r * (.5 + .45 * Math.abs(Math.sin(c.turn)))); c.n.setAttribute('transform', `translate(${a.x + dx * k - dy / m * o} ${a.y + dy * k + dx / m * o}) rotate(${Math.atan2(dy, dx) * 57.3})`); } };
  const frame = now => { raf = 0; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; rush *= Math.exp(-dt * 3); flow(dt); if (seen && !calm.matches) raf = requestAnimationFrame(frame); };
  pulse.on(() => { rush += 130; });
  addEventListener('scroll', () => { rush = Math.min(1400, rush + Math.abs(scrollY - sy) * 3); sy = scrollY; paint(); }, { passive: true }); new ResizeObserver(route).observe(run); route();
  const wake = () => { paint(); if (seen && !raf && !calm.matches) { last = 0; raf = requestAnimationFrame(frame); } }; calm.addEventListener('change', wake);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(run);
}

/* Look inside an artery. A cartoon of flow: cells speed up where the pipe is narrow, and the wall swells with each beat. */
const cv = $('#artery');
if (cv) {
  const g = cv.getContext('2d'), amt = $('#amt'), slide = $('input', amt); let W, H, mode = 'healthy', beat = 0, last = 0, t = 0, block = 0, raf = 0, seen = true;
  const M = { healthy: { bpm: 66, push: 1, swell: .05, size: .3 }, pressure: { bpm: 78, push: 1.25, swell: .13, size: .27 }, plaque: { bpm: 74, push: 1, swell: .04, size: .3 }, weak: { bpm: 92, push: .38, swell: .015, size: .33 } }, now = { ...M.healthy };
  const SAY = { healthy: 'Blood moves through with room to spare. The wall stretches a little with each beat, then rests.', pressure: 'The push is too strong and never lets up. The wall strains with every beat and gets stiffer and thicker over time.', plaque: 'LDL has built up inside the wall. Blood squeezes through what’s left, so less of it reaches the heart. Slide to change how much.', weak: 'The artery is open, but the pump behind it is tired. It beats faster to keep up, and each beat still moves less blood.' };
  const cells = Array.from({ length: 95 }, (_, i) => ({ x: (i * .6180339) % 1, y: ((i * .7548777) % 1) * 2 - 1, a: i * 1.7, r: .75 + (i % 5) * .11 }));
  const size = () => { const d = Math.min(devicePixelRatio, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
  const lump = x => Math.exp(-(((x - .56) / .13) ** 2)), pulse = x => { const p = ((beat - x * .5 + 8.3) % 1) - .5; return Math.exp(-(p ** 2) / .012); };
  const half = x => H * (now.size + now.swell * pulse(x)), open = x => half(x) * (1 - block * lump(x));
  const edge = (f, s) => { for (let i = 0; i <= 90; i++) { const x = s > 0 ? i / 90 : 1 - i / 90; g.lineTo(x * W, H / 2 - s * f(x)); } };
  const draw = () => {
    g.clearRect(0, 0, W, H); const wall = H * (mode === 'pressure' ? .075 : .05);
    g.fillStyle = '#f2f2f2'; g.beginPath(); edge(x => half(x) + wall, 1); edge(x => half(x) + wall, -1); g.fill();
    g.fillStyle = '#e10600'; g.beginPath(); edge(half, 1); edge(half, -1); g.fill();
    g.fillStyle = '#111111'; g.beginPath(); edge(open, 1); edge(open, -1); g.fill();
    g.fillStyle = '#ff3131'; for (const c of cells) { const r = H * .026 * c.r, y = H / 2 + c.y * Math.max(2, open(c.x) - r * 1.5); g.beginPath(); g.ellipse(c.x * W, y, r * 1.35, r * (.55 + .4 * Math.abs(Math.sin(c.a))), c.a * .3, 0, 7); g.fill(); }
  };
  const frame = ts => {
    raf = 0; const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; t += dt; for (const k in now) now[k] += (M[mode][k] - now[k]) * .05; block += ((mode === 'plaque' ? slide.value / 100 : 0) - block) * .06; beat = (beat + dt * now.bpm / 60) % 8;
    for (const c of cells) { const v = .05 + .2 * pulse(c.x); c.x += dt * now.push * v * Math.min(3.2, half(c.x) / open(c.x)) * (1 - block * .45) * (1 - c.y * c.y * .55); c.a += dt * 2; if (c.x > 1.03) c.x = -.03; }
    draw(); if (seen && !calm.matches) raf = requestAnimationFrame(frame);
  };
  const still = () => { Object.assign(now, M[mode]); block = mode === 'plaque' ? slide.value / 100 : 0; draw(); };
  const set = m => { mode = m; $('#flowsaid').textContent = SAY[m]; press($$('[data-flow]'), $(`[data-flow=${m}]`)); amt.hidden = m !== 'plaque'; if (calm.matches) still(); };
  $$('[data-flow]').forEach(b => { b.onclick = () => set(b.dataset.flow); }); slide.oninput = () => calm.matches && still();
  size(); addEventListener('resize', () => { size(); draw(); }); const wake = () => { if (calm.matches) still(); else if (seen && !raf) { last = 0; raf = requestAnimationFrame(frame); } }; calm.addEventListener('change', wake); new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(cv);
}

/* The morning weigh-in: 3 pounds in a day or 5 in a week means call. */
const wt = $('#wt');
if (wt) {
  const KEY = 'heart-weight', DAY = 864e5, key = d => { const x = new Date(d); return new Date(x.getFullYear(), x.getMonth(), x.getDate(), 12).getTime(); }; let log = store.get(KEY, []);
  const show = () => { $('#wtlist').replaceChildren(...log.slice(-7).reverse().map(r => el('li', {}, el('b', { textContent: r.lb + ' lb' }), new Date(r.d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })))); $('#wtwipe').hidden = !log.length; };
  wt.onsubmit = e => {
    e.preventDefault(); const lb = Math.round($('#lb').value * 10) / 10, d = key(Date.now()), ago = n => log.filter(r => r.d < d && r.d > d - (n + .5) * DAY), day = lb - Math.min(...ago(1).map(r => r.lb)), week = lb - Math.min(...ago(7).map(r => r.lb));
    log = [...log.filter(r => r.d !== d), { d, lb }].slice(-120); store.set(KEY, log); show(); const f = n => Math.round(n * 10) / 10;
    $('#wtsaid').textContent = day >= 3 ? `Up ${f(day)} pounds since yesterday. Call your doctor today. If you’re struggling to breathe, call 911.` : week >= 5 ? `Up ${f(week)} pounds this week. Call your doctor today. If you’re struggling to breathe, call 911.` : log.length > 1 ? 'Saved. No fast gain to report.' : 'Saved. Come back tomorrow morning.';
  };
  addEventListener('heart-log', () => { log = store.get(KEY, []); show(); });
  $('#wtwipe').onclick = () => { if (confirm('Erase your weights from this device?')) { log = []; store.del(KEY); $('#wtsaid').textContent = ''; show(); } }; show();
}

document.addEventListener('click', e => {
  const c = e.target.closest('[data-copy]'); if (c) (navigator.clipboard ? navigator.clipboard.writeText(c.dataset.copy) : Promise.reject()).then(() => { c.textContent = 'Copied'; }, () => { c.textContent = 'Select the link above and copy it'; });
  const f = e.target.closest('[data-field]'); if (f?.matches('button')) { const v = f.dataset.field; press($$('button[data-field]'), f); $$('tr[data-field]').forEach(r => { r.hidden = v !== 'Everything' && r.dataset.field !== v; }); }
});
document.addEventListener('submit', e => { const q = e.target.dataset.sure; if (q && !confirm(q)) e.preventDefault(); });
const print_ = k => { document.body.classList.add(k); window.print(); document.body.classList.remove(k); };

const bp = $('#bp');
if (bp) {
  const KEY = 'heart-bp'; let log = store.get(KEY, []);
  const read = (s, d) => s > 180 || d > 120 ? ['Severe', 'Wait a minute and take it again. If it’s still this high and you have chest pain, shortness of breath, back pain, numbness, weakness, or trouble seeing or speaking, call 911. If you feel fine, call your doctor now.'] : s >= 140 || d >= 90 ? ['High, stage 2', 'Share this with your doctor soon.'] : s >= 130 || d >= 80 ? ['High, stage 1', 'Keep logging, and bring this to your doctor.'] : s >= 120 ? ['Elevated', 'It’s above normal. Small changes now can help.'] : ['Normal', s < 90 || d < 60 ? 'It’s on the low side. If you feel dizzy or faint, call your doctor.' : 'Keep doing what you’re doing.'];
  const show = () => {
    const last = log.slice(-10), box = $('#chart'); box.replaceChildren(); $('#logacts').hidden = !log.length;
    $('#booklog')?.replaceChildren(...(log.length ? log.slice(-3).reverse().map(r => el('li', { textContent: `${r.s}/${r.d}` })) : [el('li', { textContent: 'Nothing yet' })]));
    if (!log.length) return;
    if (last.length > 1) { const X = i => 10 + i * 280 / (last.length - 1), Y = n => 150 - (Math.min(200, Math.max(40, n)) - 40) * .85, path = k => last.map((r, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(r[k])}`).join(''); box.innerHTML = `<svg viewBox="0 0 300 160" role="img" aria-label="Your last ${last.length} readings"><path d="${path('s')}" fill="none" stroke="#1f6fd6" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><path d="${path('d')}" fill="none" stroke="#e10600" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></svg>`; box.append(el('p', { className: 'fine', textContent: 'Blue is the top number, red is the bottom.' })); }
    box.append(el('ol', {}, ...last.slice(-5).reverse().map(r => el('li', {}, el('b', { textContent: `${r.s}/${r.d}` }), new Date(r.t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })))));
  };
  bp.onsubmit = e => { e.preventDefault(); const s = +$('#sys').value, d = +$('#dia').value; if (s <= d) { $('#bpsaid').textContent = 'The top number should be the bigger one. Check your cuff and try again.'; return; } const [n, t] = read(s, d); $('#bpsaid').replaceChildren(el('b', { textContent: n + '. ' }), t); log.push({ s, d, t: Date.now() }); log = log.slice(-200); store.set(KEY, log); show(); };
  addEventListener('heart-log', () => { log = store.get(KEY, []); show(); $$('[data-keep]').forEach(t => { if (t !== document.activeElement) t.value = store.get('heart-book-' + t.dataset.keep, ''); }); });
  $('#wipe').onclick = () => { if (confirm('Erase every reading on this device?')) { log = []; store.del(KEY); $('#bpsaid').textContent = ''; show(); } };
  $('#printlog').onclick = () => print_('p-log'); show();
}

/* The Heart Book works on its own, with or without the log above it. */
if ($('#book')) {
  if (!bp) { const log = store.get('heart-bp', []); $('#booklog')?.replaceChildren(...(log.length ? log.slice(-3).reverse().map(r => el('li', { textContent: `${r.s}/${r.d}` })) : [el('li', { textContent: 'Nothing yet' })])); }
  $('#printbook').onclick = () => print_('p-book');

  /* The book turns with your hand. Drag a page, let go halfway, or flick it. */
  const leaves = $$('.leaf'), one = matchMedia('(max-width:820px)'), book = $('#book'); let at = 0, way = 0;
  const step = () => one.matches ? 1 : 2, last = () => leaves.length - 1 - (leaves.length - 1) % step();
  const lay = p => { // p: 0 is flat on this page, 1 is flat on the next (way = 1) or the last (way = -1)
    const s = step(), to = at + way * s; leaves.forEach((l, i) => { l.classList.remove('on', 'top'); l.classList.toggle('l', s === 2 && i % 2 === 0); l.style.transform = ''; l.inert = true; });
    const on = (i, z, t = '', live) => { const l = leaves[i]; if (!l) return; l.classList.add('on'); l.style.zIndex = z; l.style.transform = t; l.inert = !live; };
    if (!way) { for (let i = at; i < at + s; i++) on(i, 1, '', true); }
    else if (s === 1) { const a = way > 0 ? at : to, q = way > 0 ? p : 1 - p; on(way > 0 ? to : at, 1); on(a, 2, `translateX(${-q * 112}%) rotate(${-q * 7}deg)`); }
    else { const a = way > 0 ? at : to, b = way > 0 ? to : at, q = clamp(way > 0 ? p : 1 - p, 0, 1) * 180; on(a, 1); on(b + 1, 1); if (q < 90) on(a + 1, 3, `rotateY(${-q}deg)`); else on(b, 3, `rotateY(${180 - q}deg)`); }
    book.classList.toggle('turning', !!way);
  };
  const label = () => { $('#prev').disabled = at === 0; $('#next').disabled = at >= last(); $('#where').textContent = `${at / step() + 1} of ${last() / step() + 1}`; };
  const page = new Spring(0, p => lay(p), { r: .5, z: .92, rest: .002, done: () => { if (page.x > .5) at += way * step(); way = 0; page.x = page.to = 0; lay(0); label(); } });
  const settle = () => { if (way) { if (page.to > .5) at += way * step(); page.set(0); way = 0; lay(0); } };
  const turn = d => { settle(); const to = at + d * step(); if (to < 0 || to > last()) return; way = d; if (calm.matches) { at = to; way = 0; lay(0); return label(); } page.set(0); page.go(1, { v: 0 }); at += d * step(); label(); at -= d * step(); };
  $('#prev').onclick = () => turn(-1); $('#next').onclick = () => turn(1); one.onchange = () => { settle(); at -= at % step(); lay(0); label(); };
  book.addEventListener('keydown', e => { if (e.target !== book) return; if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1); });
  let grab = 0; drag(book, { slop: 9, start: (e, dx, dy) => { if (Math.abs(dy) > Math.abs(dx)) return false; if (way && page.id) { grab = page.x; page.set(grab); return; } way = dx < 0 ? 1 : -1; grab = 0; if (at + way * step() < 0 || at + way * step() > last()) { way = 0; grab = null; } }, move: dx => { if (grab === null || !way) return void (book.style.transform = `translateX(${rubber(dx, 0, 0, 120)}px)`); page.set(clamp(grab - way * dx / (book.clientWidth * .8), 0, 1)); }, end: vx => { if (grab === null || !way) { const b = new Spring(rubber(0, 0, 0, 1), n => { book.style.transform = n ? `translateX(${n}px)` : ''; }); b.x = parseFloat(book.style.transform.slice(11)) || 0; return void b.go(0); } const v = -way * vx / (book.clientWidth * .8); page.go(page.x + project(v, .99) > .5 ? 1 : 0, { v }); } });
  const open = () => { way = 0; lay(0); label(); };
  $$('[data-keep]').forEach(t => { const k = 'heart-book-' + t.dataset.keep; t.value = store.get(k, ''); t.oninput = () => store.set(k, t.value); }); open();
}
$('#copybio')?.addEventListener('click', e => (navigator.clipboard ? navigator.clipboard.writeText($('#bio').textContent) : Promise.reject()).then(() => { e.target.textContent = 'Copied'; }, () => { e.target.textContent = 'Select the text above and copy it'; }));

/* Community and events */
$$('.starters').forEach(s => { s.hidden = false; s.onclick = e => { const b = e.target.closest('[data-start]'); if (!b) return; const t = $('textarea', s.parentNode); t.value = (t.value.trim() ? t.value.trimEnd() + ' ' : '') + b.dataset.start + ' '; t.focus(); }; });
if ('speechSynthesis' in window) { speechSynthesis.cancel(); $$('[data-read]').forEach(b => { b.hidden = false; b.onclick = () => { const was = b.dataset.on; speechSynthesis.cancel(); $$('[data-read]').forEach(x => { delete x.dataset.on; x.textContent = 'Read it to me'; }); if (was) return; const u = new SpeechSynthesisUtterance([...b.closest('[data-aloud]').querySelectorAll('h1,.words')].map(n => n.textContent).join('. ')); u.rate = .88; b.dataset.on = 1; b.textContent = 'Stop reading'; u.onend = () => { if (b.dataset.on) { delete b.dataset.on; b.textContent = 'Read it to me'; } }; speechSynthesis.speak(u); }; }); }
{ const seen = store.get('heart-seen', {}), here = $('[data-seen]'); if (here) { seen[here.dataset.seen] = +here.dataset.n; store.set('heart-seen', seen); } $$('[data-mine]').forEach(a => { const more = +a.dataset.n - (seen[a.dataset.mine] || 0); if (more > 0) a.after(el('span', { className: 'new', textContent: more + ' new' })); }); }
$$('[data-yt]').forEach(a => { a.onclick = e => { e.preventDefault(); a.replaceWith(el('iframe', { title: a.getAttribute('aria-label').slice(5), allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowFullscreen: true, referrerPolicy: 'strict-origin-when-cross-origin', src: `https://www.youtube-nocookie.com/embed/${a.dataset.yt}?autoplay=1&playsinline=1` })); }; });

// Keep saved conversations on this browser only.
const saveFilter = $('#savedFilter');
if (saveFilter) {
  const saved = new Set(store.get('heart-saved', [])), controls = $$('[data-save]');
  let only = false;
  function showSaved() {
    saveFilter.hidden = !controls.length;
    saveFilter.setAttribute('aria-pressed', String(only));
    saveFilter.textContent = only ? 'Show all in this list' : 'Saved in this list (' + controls.filter(b => saved.has(b.dataset.save)).length + ')';
    for (const b of controls) {
      const on = saved.has(b.dataset.save);
      b.hidden = false;
      b.setAttribute('aria-pressed',String(on));
      b.textContent = on ? 'Saved' : 'Save';
      b.closest('.conv').hidden = only && !on;
    }
  }
  for (const b of controls) b.onclick = () => {
    const id = b.dataset.save;
    if (!saved.delete(id)) saved.add(id);
    store.set('heart-saved',[...saved]);
    showSaved();
  };
  saveFilter.onclick = () => { only = !only; showSaved(); };
  showSaved();
}

for (const button of $$('[data-circle]')) {
  button.onclick = () => {
    press($$('[data-circle]'),button);
    for (const story of $$('[data-story]')) {
      story.hidden = story.dataset.story !== button.dataset.circle;
      if (!story.hidden && !calm.matches) {
        story.animate([{opacity:0, transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'});
      }
    }
  };
}
const welcome = $('.welcome');
if (welcome) {
  const enter = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    enter.disconnect();
    if (calm.matches) return;
    $$('.ripples i',welcome).forEach((ring,i) => {
      ring.animate([{transform:'scale(.2)',opacity:0},{transform:'scale(1)',opacity:1}],
        {duration:1150,delay:i*170,easing:'cubic-bezier(.18,.76,.25,1)',fill:'backwards'});
    });
    $('.coachArt img',welcome).animate([{transform:'translateY(16%)'},{transform:'none'}],{duration:920,easing:'ease-out'});
    $('.intro h2',welcome).animate([{letterSpacing:'.04em',opacity:0},{letterSpacing:'-.04em',opacity:1}],{duration:800,easing:'ease-out'});
  }, {threshold:.16});
  enter.observe(welcome);
}
for (const button of $$('[data-answer]')) {
  button.onclick = () => {
    const field = $('#say textarea');
    const draft = field.value.replace(/^@[^\n]+\n/, '');
    field.value = ('@' + button.dataset.answer + '\n' + draft);
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  };
}
