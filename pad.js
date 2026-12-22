/* The video pad. Up to six videos that move like things on a table. Drop one on another and they trade places.
   "Around the heart" hangs them on a ring that turns. "Look closer" makes one big and draws lines to everything it connects to. */
import { calm, Spring, drag, project, rubber, clamp, heart, store, el } from './fluid.js';
export const NOTES = 'heart-notes', HOST = 'https://www.youtube-nocookie.com';
export const mins = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const NS = 'http://www.w3.org/2000/svg', svg = (t, a = {}) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); return n; };
const HEART = 'M50 90C50 90 4 62 4 31C4 14 16 4 29 4C40 4 47 10 50 18C53 10 60 4 71 4C84 4 96 14 96 31C96 62 50 90 50 90Z', MAX = 6, GAP = .02;

export function makePad(root, vids, ties, say) {
  const $ = (s, r = root) => r.querySelector(s), $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const pad = Object.assign($('#pad'), { tabIndex: -1 }), phone = matchMedia('(max-width:820px)'), pieces = new Map(), told = { list: [], state: [] };
  const cords = svg('svg', { class: 'cords', 'aria-hidden': 'true' }), core = el('button', { type: 'button', className: 'core', hidden: true, ariaLabel: 'Turn the ring' });
  core.innerHTML = `<svg viewBox="0 0 100 92" aria-hidden="true"><path d="${HEART}"/></svg><span>Turn</span>`; pad.append(cords, core);
  let mode = 'big', near = null, panel = null, top = 10, quiet = false, W = 1, H = 1, due = 0;
  const list = () => [...pieces.values()], tell = (what, x, theirs) => { if (!quiet) told[what].forEach(f => f(x, theirs)); };

  /* Where everything goes. Each place is [left, top, width, height] as shares of the pad. */
  const LAY = { 1: [[0, 0, 1, 1]], 2: [[0, .1, .49, .8], [.51, .1, .49, .8]], 3: [[0, 0, .655, 1], [.675, 0, .325, .49], [.675, .51, .325, .49]], 4: [[0, 0, .655, .64], [.675, 0, .325, .49], [.675, .51, .325, .49], [0, .66, .325, .34]], 5: [[0, 0, .655, .64], [.675, 0, .325, .49], [.675, .51, .325, .49], [0, .66, .32, .34], [.335, .66, .32, .34]], 6: [[0, 0, .655, .64], [.675, 0, .325, .32], [.675, .34, .325, .32], [0, .68, .32, .32], [.335, .68, .32, .32], [.675, .68, .325, .32]] };
  const even = n => { const c = n < 2 ? 1 : n < 5 ? 2 : 3, r = Math.ceil(n / c), w = (1 - (c - 1) * GAP) / c, h = Math.min(.8, (1 - (r - 1) * GAP) / r), y0 = (1 - r * h - (r - 1) * GAP) / 2; return Array.from({ length: n }, (_, i) => { const row = Math.floor(i / c), left = n - row * c, inset = left < c ? (1 - left * w - (left - 1) * GAP) / 2 : 0; return [inset + (i % c) * (w + GAP), y0 + row * (h + GAP), w, h]; }); };
  const tall = w => Math.min(1, (w * W * 9 / 16 + 42 + clamp(360 - w * W, 0, 70)) / H); // a 16 by 9 picture plus its title, which takes more lines on a small one
  const onRing = (i, n) => { const a = Math.PI / 2 + (i / n) * 2 * Math.PI + turn.x, d = (1 + Math.sin(a)) / 2, w = .22 + .24 * d ** 1.6, h = tall(w); return [clamp(.5 + .39 * Math.cos(a) - w / 2, 0, 1 - w), clamp(.4 + .4 * Math.sin(a) - h / 2 + .06 * d, 0, 1 - h), w, h, d]; };
  const turn = new Spring(0, () => { if (mode === 'ring' && !near) list().forEach((p, i, a) => { const b = onRing(i, a.length); p.n.style.zIndex = 2 + Math.round(b[4] * 6); b.length = 4; b.forEach((x, k) => p.sp[k].set(x)); }); }, { r: .7, z: .8, rest: .002 });

  const put = p => { Object.assign(p.n.style, { left: p.b[0] * 100 + '%', top: p.b[1] * 100 + '%', width: p.b[2] * 100 + '%', height: p.b[3] * 100 + '%' }); if (!due) due = requestAnimationFrame(string); };
  const glide = (p, to, v = []) => to.slice(0, 4).forEach((n, i) => p.sp[i].go(n, { v: v[i] ?? p.sp[i].v })); // every edge of a video has its own spring
  const fit = b => { b[2] = Math.min(1, Math.max(.2, b[2])); b[3] = Math.min(1, Math.max(.24, b[3])); b[0] = Math.min(1 - b[2], Math.max(0, b[0])); b[1] = Math.min(1 - b[3], Math.max(0, b[1])); };
  function lay() {
    const all = list(), n = all.length; W = pad.clientWidth || 1; H = pad.clientHeight || 1;
    pad.dataset.mode = near ? 'near' : mode; core.hidden = !(mode === 'ring' && !near && n > 1); all.forEach((p, i) => { p.n.style.order = p === near ? -2 : i; p.n.classList.toggle('big', phone.matches && (p === near || (!near && mode === 'big' && !i && n > 1))); p.n.classList.toggle('near-me', p === near); });
    if (near) { const rest = all.filter(p => p !== near), h = tall(.62), y = Math.min(h + .03, .8), w = Math.min(.2, (.62 - .01 * (rest.length - 1)) / rest.length); glide(near, [0, 0, .62, Math.min(h, rest.length ? .8 : 1)]); near.n.style.zIndex = 9; rest.forEach((p, i) => { p.n.style.zIndex = 2; glide(p, [i * (w + .01), y, w, Math.min(1 - y, tall(w))]); }); }
    else if (mode === 'ring') all.forEach((p, i) => { const b = onRing(i, n); p.n.style.zIndex = 2 + Math.round(b[4] * 6); glide(p, b); });
    else if (mode !== 'free' && n) { const l = mode === 'even' ? even(n) : LAY[n]; all.forEach((p, i) => { p.n.style.zIndex = 2; glide(p, l[i]); }); }
    $$('[data-arrange]').forEach(b => b.setAttribute('aria-pressed', !near && b.dataset.arrange === mode)); if (!due) due = requestAnimationFrame(string);
  }
  const arrange = m => { far(false); mode = m; if (m === 'ring') turn.set(0); lay(); };
  const order = ids => { const was = new Map(pieces); pieces.clear(); ids.forEach(i => pieces.set(i, was.get(i))); };
  const moved = () => tell('list', [...pieces.keys()]), swap = (a, b) => { const l = [...pieces.keys()], i = l.indexOf(a.v.id), j = l.indexOf(b.v.id); [l[i], l[j]] = [l[j], l[i]]; order(l); moved(); };

  /* The lines. From the heart to each video on the ring, or from the close-up to each thing it connects to. */
  function string() {
    due = 0; const from = []; cords.setAttribute('viewBox', `0 0 ${W} ${H}`);
    if (!phone.matches && near && panel) { const r = pad.getBoundingClientRect(), x = (near.b[0] + near.b[2]) * W, y = (near.b[1] + near.b[3] / 2) * H; $$('.tie', panel).forEach(t => { const q = t.getBoundingClientRect(), ty = q.top - r.top + 15, tx = q.left - r.left - 23; if (ty > 0 && ty < H) from.push(`M${x} ${y}C${x + 46} ${y} ${tx - 60} ${ty} ${tx} ${ty}`); }); }
    else if (!phone.matches && mode === 'ring' && !core.hidden) list().forEach(p => { const x = (p.b[0] + p.b[2] / 2) * W, y = (p.b[1] + p.b[3] / 2) * H, cx = W / 2, cy = H * .38; from.push(`M${cx} ${cy}Q${cx} ${(cy + y) / 2 + 40} ${x} ${y}`); });
    while (cords.children.length > from.length * 2) cords.lastChild.remove();
    while (cords.children.length < from.length * 2) cords.append(svg('path', { pathLength: 1, class: 'cord' }), svg('path', { pathLength: 1, class: 'beat' }));
    from.forEach((d, i) => { cords.children[i * 2].setAttribute('d', d); cords.children[i * 2 + 1].setAttribute('d', d); });
  }
  heart.on((t, ms) => { if (calm.matches || !cords.children.length) return; [...cords.querySelectorAll('.beat')].forEach(p => p.animate([{ strokeDashoffset: .12, opacity: 1 }, { strokeDashoffset: -1, opacity: 1 }], { duration: Math.min(ms * .9, 1100), easing: 'cubic-bezier(.3,0,.4,1)' })); if (!core.hidden) core.firstChild.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.13)', offset: .15 }, { transform: 'scale(1)', offset: .32 }, { transform: 'scale(1.06)', offset: .46 }, { transform: 'scale(1)' }], { duration: Math.min(ms, 900) }); });
  const step = () => 2 * Math.PI / Math.max(1, pieces.size), settle = v => turn.go(Math.round((turn.x + v) / step()) * step());
  core.onclick = () => turn.go(Math.round(turn.to / step()) * step() + step()); core.onkeydown = e => { const m = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (m) { e.preventDefault(); turn.go(Math.round(turn.to / step()) * step() + m * step()); } };
  { let a0 = 0; drag(core, { slop: 4, start: () => { a0 = turn.x; }, move: dx => turn.set(a0 - dx / W * 3.4), end: vx => settle(-vx / W * 3.4 * .22) }); }

  /* Playing. YouTube tells the page where each video is, so notes can carry a time and a room can keep up. */
  const yt = (p, func, ...args) => p.f?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), HOST);
  const hear = p => { for (const q of pieces.values()) { const on = q === p; q.loud = on; if (q.f) yt(q, on ? 'unMute' : 'mute'); q.s.setAttribute('aria-pressed', on); q.s.textContent = on ? 'Sound on' : 'Sound'; q.n.classList.toggle('loud', on); } };
  const play = (p, loud, at) => {
    if (p.f) { if (at != null) yt(p, 'seekTo', at, true); yt(p, 'playVideo'); } else {
      p.f = el('iframe', { title: p.v.title, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowFullscreen: true, referrerPolicy: 'strict-origin-when-cross-origin', src: `${HOST}/embed/${p.v.id}?autoplay=1&mute=${loud ? 0 : 1}&playsinline=1&rel=0&enablejsapi=1${at ? '&start=' + Math.floor(at) : ''}&origin=${encodeURIComponent(location.origin)}` });
      const f = p.f; let tries = 0; const listen = () => { if (p.f !== f || p.t != null || tries++ > 20) return; f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: p.v.id, channel: 'widget' }), HOST); setTimeout(listen, 500); }; f.onload = listen;
      p.in.replaceChildren(p.f); p.s.hidden = false;
    }
    if (loud) hear(p);
  };
  const halt = p => { clearTimeout(p.late); p.want = null; p.first = false; p.hush = 0; p.f = null; p.t = null; p.state = 0; p.loud = false; p.s.hidden = true; p.s.setAttribute('aria-pressed', false); p.s.textContent = 'Sound'; p.n.classList.remove('loud'); const b = el('button', { type: 'button', className: 'play', ariaLabel: 'Play ' + p.v.title }, el('img', { src: p.v.pic, alt: '', draggable: false })); b.onclick = () => { play(p, true); p.s.focus({ preventScroll: true }); tell('state', { id: p.v.id, on: true, t: 0 }); }; p.in.replaceChildren(b); };
  const out = p => tell('state', { id: p.v.id, on: p.state === 1, t: p.t || 0 });
  addEventListener('message', e => {
    if (e.origin !== HOST) return; const p = list().find(q => q.f && q.f.contentWindow === e.source); if (!p) return; let i; try { i = JSON.parse(e.data).info; } catch { return; } if (!i || typeof i !== 'object') return;
    const now = performance.now(), was = p.t == null ? null : p.state === 1 ? p.t + (now - p.seen) / 1000 : p.t, state = i.playerState ?? p.state; if (typeof i.currentTime === 'number') { p.t = i.currentTime; p.seen = now; }
    const jumped = was != null && typeof i.currentTime === 'number' && Math.abs(i.currentTime - was) > 3, flipped = state !== p.state && (state === 1 || state === 2); p.state = state === 3 ? p.state : state;
    if (p.first) { if (state !== 1 || !flipped) return; p.first = false; p.hush = now + 3000; const at = p.want.t + (now - p.want.at) / 1000; if (!p.want.on) yt(p, 'pauseVideo'); else if (Math.abs((p.t || 0) - at) > 1.5) yt(p, 'seekTo', at, true); return; } // it took a while to load, so catch up with the room
    if (now > (p.hush || 0)) { if (flipped || (jumped && state === 1)) out(p); }
    else if (flipped) { clearTimeout(p.late); const f = p.f; p.late = setTimeout(() => { if (p.f === f && p.want && (p.state === 1) !== p.want.on) { p.want.on = p.state === 1; out(p); } }, 500); } // doing the opposite of what the room asked means a person pressed it
  });

  /* Look closer */
  function far(back = true) { if (!near) return; const was = near; near = null; panel?.remove(); panel = null; if (back) { lay(); was.c.focus({ preventScroll: true }); } }
  function look(p) {
    if (near === p) return far(); far(false); near = p; const t = ties[p.v.id]; panel = el('div', { className: 'ties', ariaLabel: 'Connected to ' + p.v.title }); panel.setAttribute('role', 'group');
    const tie = (h, ...k) => { const d = el('div', { className: 'tie' }, el('h3', { textContent: h }), ...k); panel.append(d); return d; };
    if (t?.moments.length) tie('Jump to', el('div', { className: 'jumps' }, ...t.moments.map(([s, l]) => { const b = el('button', { type: 'button' }, el('b', { textContent: mins(s) }), ' ' + l); b.onclick = () => { play(p, true, s); tell('state', { id: p.v.id, on: true, t: s }); }; return b; })));
    if (t) {
      const ask = el('button', { type: 'button', textContent: 'Save this question' }); ask.dataset.question = t.ask; tie('Ask your doctor', el('p', { textContent: '“' + t.ask + '”' }), ask);
      const more = t.next.filter(i => vids[i]).slice(0, 2); if (more.length) tie('Watch next', el('div', { className: 'jumps' }, ...more.map(i => { const b = el('button', { type: 'button', textContent: vids[i].title }); b.onclick = () => next(p, i); return b; })));
      tie('Keep going', el('div', { className: 'jumps' }, el('a', { href: '/heart-to-heart?topic=' + encodeURIComponent(t.talk) + '#talk', textContent: 'Talk about it: ' + t.talk }), el('a', { href: '/library#' + t.lib, textContent: 'Look it up: ' + t.name })));
    }
    const box = el('textarea', { rows: 2, maxLength: 400 }), keep = el('button', { textContent: 'Keep this note' }), f = el('form', {}, el('label', {}, 'What stood out?', box), keep); tie('My note', f);
    f.onsubmit = e => { e.preventDefault(); const text = box.value.trim(); if (!text) return box.focus(); const l = store.get(NOTES, []); l.push({ v: p.v.id, title: p.v.title, t: p.t ? Math.floor(p.t) : 0, text }); store.set(NOTES, l.slice(-60)); box.value = ''; dispatchEvent(new Event('heart-notes')); say(p.t ? `Kept, with the time ${mins(p.t)}. It goes on your visit sheet.` : 'Kept. It goes on your visit sheet.'); };
    const back = el('button', { type: 'button', className: 'back', textContent: 'Back to all the videos' }); back.onclick = () => far(); panel.append(back); panel.onkeydown = e => { if (e.key === 'Escape') far(); }; panel.onscroll = () => { if (!due) due = requestAnimationFrame(string); };
    pad.append(panel); lay(); if (!calm.matches) [...panel.children].forEach((n, i) => n.animate([{ opacity: 0, transform: 'translateX(26px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 160 + i * 70, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'backwards' }));
    if (phone.matches) p.n.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); say(`Looking closer at ${p.v.title}.`);
  }
  const next = (from, id) => { let p = pieces.get(id); if (!p) { if (pieces.size >= MAX) drop(list().find(q => q !== from && !q.f) || list().find(q => q !== from)); p = add(id); } look(p); $('.play', p.n)?.focus({ preventScroll: true }); };

  const mark = () => { $$('[data-v]').forEach(a => a.setAttribute('aria-current', pieces.has(a.dataset.v))); };
  const drop = p => { if (near === p) far(false); p.n.remove(); pieces.delete(p.v.id); mark(); tell('list', [...pieces.keys()]); };
  const add = (id, b) => {
    const v = vids[id], p = { v, b: b ? [...b] : [.3, .25, .4, .5], f: null, loud: false, t: null }; p.sp = p.b.map((n, i) => new Spring(n, x => { p.b[i] = x; put(p); }, { r: .42, z: .82, rest: .0004 }));
    const grip = el('button', { type: 'button', className: 'grip', textContent: v.title, title: `${v.title}, ${v.by}` }), x = el('button', { type: 'button', className: 'x', textContent: '×', ariaLabel: 'Take away ' + v.title }), size = el('span', { className: 'size' });
    p.c = el('button', { type: 'button', className: 'look', textContent: 'Look closer', ariaLabel: 'Look closer at ' + v.title }); p.c.onclick = () => look(p);
    p.s = el('button', { type: 'button', className: 'snd', textContent: 'Sound', hidden: true, ariaLabel: 'Sound on ' + v.title }); p.in = el('div', { className: 'in' });
    const head = el('header', {}, grip, p.s, p.c, x); p.n = el('article', { className: 'vid' }, head, p.in, size); grip.setAttribute('aria-description', 'Press Enter to make it the big one. Arrow keys move it. Hold Shift to resize.');
    p.s.onclick = () => hear(p.loud ? null : p); x.onclick = () => { const all = list(), i = all.indexOf(p); drop(p); lay(); say(v.title + ' is off the pad.'); const q = all[i + 1] || all[i - 1]; (q ? $('.grip', q.n) : pad).focus({ preventScroll: true }); };
    grip.onclick = () => { if (near) return look(p); mode = mode === 'free' ? 'big' : mode; if (mode === 'ring') return turn.go(turn.to + [...pieces.keys()].indexOf(id) * -step() - (turn.to % (2 * Math.PI))); const was = [...pieces.keys()]; if (was[0] !== id) { order([id, ...was.filter(i => i !== id)]); moved(); } lay(); };
    grip.onkeydown = e => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!m || phone.matches || near) return; e.preventDefault(); free(); const o = e.shiftKey ? 2 : 0, b = p.sp.map(q => q.to); b[o] += m[0] * .04; b[o + 1] += m[1] * .04; fit(b); glide(p, b); };
    // Follows your hand exactly, gives a little at the edges, and keeps going when you throw it
    const hold = (t, o) => { let r, from; drag(t, { slop: 3, skip: '.x,.snd,.look', start: () => { if (phone.matches || near) return false; grip.focus({ preventScroll: true }); r = pad.getBoundingClientRect(); from = [p.b[o], p.b[o + 1]]; pad.classList.add('busy'); p.n.classList.add('held'); p.n.style.zIndex = ++top; },
      move: (dx, dy) => { const lo = o ? [.2, .24] : [0, 0], hi = o ? [1 - p.b[0], 1 - p.b[1]] : [1 - p.b[2], 1 - p.b[3]]; [dx / r.width, dy / r.height].forEach((d, i) => p.sp[o + i].set(rubber(from[i] + d, lo[i], hi[i], .3))); if (!o) { const q = under(p); list().forEach(k => k.n.classList.toggle('trade', k === q)); } },
      end: (vx, vy) => { pad.classList.remove('busy'); p.n.classList.remove('held'); const q = !o && under(p); list().forEach(k => k.n.classList.remove('trade')); if (q) { swap(p, q); say(`${p.v.title} and ${q.v.title} traded places.`); return lay(); } free(); const v = [vx / r.width, vy / r.height], b = [...p.b]; b[o] += o ? 0 : project(v[0], .99); b[o + 1] += o ? 0 : project(v[1], .99); fit(b); const vel = [0, 0, 0, 0]; vel[o] = v[0]; vel[o + 1] = v[1]; glide(p, b, vel); } }); };
    hold(head, 0); hold(size, 2); pieces.set(id, p); halt(p); p.n.style.zIndex = ++top; pad.insertBefore(p.n, panel); put(p); mark(); if (!calm.matches) p.in.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,1.3,.4,1)' }); tell('list', [...pieces.keys()]); return p;
  };
  const free = () => { if (mode === 'free') return; mode = 'free'; pad.dataset.mode = mode; core.hidden = true; $$('[data-arrange]').forEach(b => b.setAttribute('aria-pressed', false)); };
  const under = p => { if (!['big', 'even'].includes(mode)) return; const x = p.b[0] + p.b[2] / 2, y = p.b[1] + p.b[3] / 2; return list().find(q => q !== p && Math.abs(q.b[0] + q.b[2] / 2 - x) < q.b[2] * .28 && Math.abs(q.b[1] + q.b[3] / 2 - y) < q.b[3] * .28); };
  let wide = 0; new ResizeObserver(() => { if (Math.abs(pad.clientWidth - wide) < 2 && Math.abs(pad.clientHeight - H) < 2) return; wide = pad.clientWidth; if (mode !== 'free' || near) lay(); }).observe(pad); phone.addEventListener('change', lay);

  // Videos that stay on the pad keep playing. `theirs` means somebody else in the room did it.
  const set = (ids, theirs) => { ids = ids.filter(i => vids[i]).slice(0, MAX); quiet = true; list().forEach(p => ids.includes(p.v.id) || drop(p)); ids.forEach(i => pieces.has(i) || add(i)); order(ids); if (mode === 'free') mode = 'big'; if (mode === 'ring') turn.set(0); lay(); quiet = false; tell('list', ids, theirs); };
  return { MAX, pieces, list: () => [...pieces.keys()], add, drop, set, lay, arrange, play, look,
    stop: p => { if (!p.f) return; const t = p.t || 0; halt(p); tell('state', { id: p.v.id, on: false, t }); }, on: (what, f) => told[what].push(f),
    // From somebody else in the room. `want` is what the room is doing, and `hush` is how long our own player may take to do it without that echoing back.
    follow: ({ id, on, t }) => { const p = pieces.get(id); if (!p) return; const now = performance.now(), fresh = !p.f; if (fresh && !on) return; p.want = { on, t, at: now }; p.hush = Math.max(p.hush || 0, now + 3000); if (on) { if (fresh) p.first = true; play(p, false, fresh || Math.abs((p.t || 0) - t) > 3 ? t : undefined); } else { if (Math.abs((p.t || 0) - t) > 1) yt(p, 'seekTo', t, true); yt(p, 'pauseVideo'); } } };
}
