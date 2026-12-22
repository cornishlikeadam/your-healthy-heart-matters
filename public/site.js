const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } }, del(k) { try { localStorage.removeItem(k); } catch { /* private window */ } } };
const el = (t, p = {}, ...kids) => { const n = Object.assign(document.createElement(t), p); n.append(...kids); return n; };
const press = (list, on) => list.forEach(b => b.setAttribute('aria-pressed', b === on));
const calm = matchMedia('(prefers-reduced-motion:reduce)');

/* The heart at the top. It beats at 60 until you tap along with your own pulse, then it beats at yours. */
const heart = $('.beat');
if (heart) {
  const tap = $('#tap'), out = $('#bpm'), tube = $('.tube'), spark = $('.spark'); let rate = 60, taps = [], timer, seen = true;
  const thump = () => {
    clearTimeout(timer); if (calm.matches || !seen) return; const ms = 60000 / rate;
    heart.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.09)', offset: .16 }, { transform: 'scale(1)', offset: .32 }, { transform: 'scale(1.05)', offset: .44 }, { transform: 'scale(1)' }], { duration: Math.min(ms, 900), easing: 'ease-out' });
    spark.animate([{ strokeDashoffset: .05, opacity: 1 }, { strokeDashoffset: -.95, opacity: 1 }], { duration: Math.min(ms * .95, 1000), easing: 'cubic-bezier(.3,0,.4,1)' });
    timer = setTimeout(thump, ms);
  };
  if (!calm.matches) tube.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1700, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'backwards' }).finished.then(thump, () => {});
  tap.onclick = e => {
    const now = e.timeStamp; if (taps.length && now - taps.at(-1) > 2600) taps = []; if (taps.length && now - taps.at(-1) < 230) return; taps.push(now); taps = taps.slice(-13);
    if (!calm.matches) heart.animate([{ transform: 'scale(1.1)' }, { transform: 'scale(1)' }], 220);
    if (taps.length < 6) { out.textContent = `Keep going. ${6 - taps.length} more.`; return; }
    const gaps = taps.slice(1).map((t, i) => t - taps[i]).sort((a, b) => a - b); rate = Math.round(60000 / gaps[gaps.length >> 1]); rate = Math.min(200, Math.max(35, rate));
    $('span', tap).textContent = rate + ' a minute'; out.textContent = rate > 100 ? 'Over 100. If you’ve been sitting still, mention it to your doctor.' : rate < 60 ? 'Under 60. That can be normal, and so can some medicines. If you feel dizzy or faint, call your doctor.' : 'Resting, 60 to 100 is usual for most adults.'; clearTimeout(timer); timer = setTimeout(thump, 1200);
  };
  new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) thump(); }).observe(heart);
}

/* The line. It leaves the hero, swings past each section and ends at the call form. */
const line = $('#line');
if (line) {
  const run = line.parentElement, [back, front, blip] = $$('path', line); let len = 1, at = 0;
  const route = () => {
    const W = run.clientWidth, H = run.clientHeight; line.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const slim = W <= 820, pts = [[W * (slim ? .5 : .83), -20], ...$$('.r', run).map(r => { const a = +r.dataset.at; return [W * (slim ? (a > .5 ? .92 : .08) : a), r.offsetTop + r.offsetHeight / 2]; }), [W * .5, H + 20]];
    let d = `M${pts[0]}`; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], m = (y1 - y0) * .5; d += `C${x0} ${y0 + m} ${x1} ${y1 - m} ${x1} ${y1}`; }
    [back, front, blip].forEach(p => p.setAttribute('d', d)); len = back.getTotalLength(); front.style.strokeDasharray = `${len} ${len}`; blip.style.strokeDasharray = `46 ${len}`; paint();
  };
  const paint = () => { const b = run.getBoundingClientRect(); at = calm.matches ? 1 : Math.min(1, Math.max(0, (innerHeight * .62 - b.top) / b.height)); front.style.strokeDashoffset = len * (1 - at); blip.style.strokeDashoffset = -len * at + 46; blip.style.opacity = at > 0 && at < 1 ? 1 : 0; };
  addEventListener('scroll', paint, { passive: true }); new ResizeObserver(route).observe(run); route();
}

/* Look inside an artery. A cartoon of flow: cells speed up where the pipe is narrow, and the wall swells with each beat. */
const cv = $('#artery');
if (cv) {
  const g = cv.getContext('2d'), amt = $('#amt'), slide = $('input', amt); let W, H, mode = 'healthy', beat = 0, last = 0, t = 0, block = 0, raf = 0, seen = true;
  const M = { healthy: { bpm: 66, push: 1, swell: .05, size: .3 }, pressure: { bpm: 78, push: 1.25, swell: .13, size: .27 }, plaque: { bpm: 74, push: 1, swell: .04, size: .3 }, weak: { bpm: 92, push: .38, swell: .015, size: .33 } }, now = { ...M.healthy };
  const SAY = { healthy: 'Blood moves through with room to spare. The wall stretches a little with each beat, then rests.', pressure: 'The push is too strong and never lets up. The wall strains with every beat and gets stiffer and thicker over time.', plaque: 'LDL has built up inside the wall. Blood squeezes through what’s left, so less of it reaches the heart. Slide to change how much.', weak: 'The artery is open, but the pump behind it is tired. It beats faster to keep up, and each beat still moves less blood.' };
  const cells = Array.from({ length: 95 }, (_, i) => ({ x: (i * .6180339) % 1, y: ((i * .7548777) % 1) * 2 - 1, a: i * 1.7, r: .75 + (i % 5) * .11 }));
  const size = () => { const d = Math.min(devicePixelRatio, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
  const lump = x => Math.exp(-(((x - .56) / .13) ** 2)), pulse = x => { const p = (beat - x * .5 + 8) % 1; return Math.exp(-((p - .2) ** 2) / .012); };
  const half = x => H * (now.size + now.swell * pulse(x)), open = x => half(x) * (1 - block * lump(x));
  const edge = (f, s) => { for (let i = 0; i <= 90; i++) { const x = s > 0 ? i / 90 : 1 - i / 90; g.lineTo(x * W, H / 2 - s * f(x)); } };
  const draw = () => {
    g.clearRect(0, 0, W, H); const wall = H * (mode === 'pressure' ? .075 : .05);
    g.fillStyle = '#a9ecdf'; g.beginPath(); edge(x => half(x) + wall, 1); edge(x => half(x) + wall, -1); g.fill();
    g.fillStyle = '#ffe3a8'; g.beginPath(); edge(half, 1); edge(half, -1); g.fill();
    g.fillStyle = '#06282d'; g.beginPath(); edge(open, 1); edge(open, -1); g.fill();
    g.fillStyle = '#ffb489'; for (const c of cells) { const r = H * .026 * c.r, y = H / 2 + c.y * Math.max(2, open(c.x) - r * 1.5); g.beginPath(); g.ellipse(c.x * W, y, r * 1.35, r * (.55 + .4 * Math.abs(Math.sin(c.a))), c.a * .3, 0, 7); g.fill(); }
  };
  const frame = ts => {
    raf = 0; const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; t += dt; for (const k in now) now[k] += (M[mode][k] - now[k]) * .05; block += ((mode === 'plaque' ? slide.value / 100 : 0) - block) * .06; beat = (beat + dt * now.bpm / 60) % 8;
    for (const c of cells) { const v = .05 + .2 * pulse(c.x); c.x += dt * now.push * v * Math.min(3.2, half(c.x) / open(c.x)) * (1 - block * .45) * (1 - c.y * c.y * .55); c.a += dt * 2; if (c.x > 1.03) c.x = -.03; }
    draw(); if (seen) raf = requestAnimationFrame(frame);
  };
  const still = () => { Object.assign(now, M[mode]); block = mode === 'plaque' ? slide.value / 100 : 0; draw(); };
  const set = m => { mode = m; $('#flowsaid').textContent = SAY[m]; press($$('[data-flow]'), $(`[data-flow=${m}]`)); amt.hidden = m !== 'plaque'; if (calm.matches) still(); };
  $$('[data-flow]').forEach(b => { b.onclick = () => set(b.dataset.flow); }); slide.oninput = () => calm.matches && still();
  size(); addEventListener('resize', () => { size(); draw(); }); if (calm.matches) still(); else new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) { last = 0; raf = requestAnimationFrame(frame); } }).observe(cv);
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
  $('#wtwipe').onclick = () => { if (confirm('Erase your weights from this device?')) { log = []; store.del(KEY); $('#wtsaid').textContent = ''; show(); } }; show();
}

document.addEventListener('click', e => {
  const c = e.target.closest('[data-copy]'); if (c) navigator.clipboard.writeText(c.dataset.copy).then(() => { c.textContent = 'Copied'; }, () => { c.textContent = 'Select the link above and copy it'; });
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
    $('#booklog').replaceChildren(...(log.length ? log.slice(-3).reverse().map(r => el('li', { textContent: `${r.s}/${r.d}` })) : [el('li', { textContent: 'Nothing yet' })]));
    if (!log.length) return;
    if (last.length > 1) { const X = i => 10 + i * 280 / (last.length - 1), Y = n => 150 - (Math.min(200, Math.max(40, n)) - 40) * .85, path = k => last.map((r, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(r[k])}`).join(''); box.innerHTML = `<svg viewBox="0 0 300 160" role="img" aria-label="Your last ${last.length} readings"><path d="${path('s')}" fill="none" stroke="#005057" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><path d="${path('d')}" fill="none" stroke="#c2562a" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></svg>`; box.append(el('p', { className: 'fine', textContent: 'Teal is the top number, orange is the bottom.' })); }
    box.append(el('ol', {}, ...last.slice(-5).reverse().map(r => el('li', {}, el('b', { textContent: `${r.s}/${r.d}` }), new Date(r.t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })))));
  };
  bp.onsubmit = e => { e.preventDefault(); const s = +$('#sys').value, d = +$('#dia').value; if (s <= d) { $('#bpsaid').textContent = 'The top number should be the bigger one. Check your cuff and try again.'; return; } const [n, t] = read(s, d); $('#bpsaid').replaceChildren(el('b', { textContent: n + '. ' }), t); log.push({ s, d, t: Date.now() }); log = log.slice(-200); store.set(KEY, log); show(); };
  $('#wipe').onclick = () => { if (confirm('Erase every reading on this device?')) { log = []; store.del(KEY); $('#bpsaid').textContent = ''; show(); } };
  $('#printlog').onclick = () => print_('p-log'); $('#printbook').onclick = () => print_('p-book'); show();

  const leaves = $$('.leaf'), one = matchMedia('(max-width:820px)'), book = $('#book'); let at = 0;
  const open = turn => { const step = one.matches ? 1 : 2; at = Math.max(0, Math.min(leaves.length - 1, at)); at -= at % step; leaves.forEach((l, i) => { const on = i >= at && i < at + step; l.classList.toggle('on', on); l.classList.toggle('l', !one.matches && i % 2 === 0); l.classList.toggle('turn', on && turn); }); $('#prev').disabled = at === 0; $('#next').disabled = at + step >= leaves.length; $('#where').textContent = `${Math.floor(at / step) + 1} of ${Math.ceil(leaves.length / step)}`; };
  const turn = d => { at += d * (one.matches ? 1 : 2); open(true); };
  $('#prev').onclick = () => turn(-1); $('#next').onclick = () => turn(1); one.onchange = () => open(false);
  book.addEventListener('keydown', e => { if (e.target !== book) return; if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1); });
  let sx = 0; book.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true }); book.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 60) turn(d < 0 ? 1 : -1); });
  $$('[data-keep]').forEach(t => { const k = 'heart-book-' + t.dataset.keep; t.value = store.get(k, ''); t.oninput = () => store.set(k, t.value); }); open(false);
}
$('#copybio')?.addEventListener('click', e => navigator.clipboard.writeText($('#bio').textContent).then(() => { e.target.textContent = 'Copied'; }, () => { e.target.textContent = 'Select the text above and copy it'; }));
