/* The Emergency Zone. Pick what's happening: the picture, steps, tool and videos all change together. */
import { calm, Spring, drag, project, rubber } from './fluid.js';
const root = document.querySelector('#zone');
if (root) {
  const $ = (s, r = root) => r.querySelector(s), $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const pad = $('#pad'), said = $('.zsaid'), sets = JSON.parse($('#zscenes').textContent), phone = matchMedia('(max-width:820px)');
  const vids = Object.fromEntries($$('[data-v]').map(a => [a.dataset.v, { id: a.dataset.v, title: $('b', a).textContent, by: a.dataset.by }]));
  const MAX = 6, pieces = new Map(); let top = 1, scene = '', stop = () => {};
  const el = (t, p = {}, ...k) => { const n = Object.assign(document.createElement(t), p); n.append(...k); return n; };
  const say = t => { said.textContent = t; };
  root.classList.add('on');

  /* the pad */
  // [x, y, w, h] as shares of the pad: one large on a two-thirds line, the rest around it
  const LAY = { 1: [[0, 0, 1, 1]], 2: [[0, .1, .49, .8], [.51, .1, .49, .8]], 3: [[0, 0, .655, 1], [.675, 0, .325, .49], [.675, .51, .325, .49]], 4: [[0, 0, .655, .64], [.675, 0, .325, .49], [.675, .51, .325, .49], [0, .66, .325, .34]], 5: [[0, 0, .655, .64], [.675, 0, .325, .49], [.675, .51, .325, .49], [0, .66, .32, .34], [.335, .66, .32, .34]], 6: [0, 1, 2, 3, 4, 5].map(i => [(i % 3) * .3375, i > 2 ? .51 : 0, .325, .49]) };
  const put = p => Object.assign(p.n.style, { left: p.b[0] * 100 + '%', top: p.b[1] * 100 + '%', width: p.b[2] * 100 + '%', height: p.b[3] * 100 + '%' });
  const glide = (p, to, v = []) => to.forEach((n, i) => p.sp[i].go(n, { v: v[i] ?? p.sp[i].v })); // every edge of a video has its own spring
  const fit = b => { b[2] = Math.min(1, Math.max(.2, b[2])); b[3] = Math.min(1, Math.max(.24, b[3])); b[0] = Math.min(1 - b[2], Math.max(0, b[0])); b[1] = Math.min(1 - b[3], Math.max(0, b[1])); };
  const line = () => { const l = LAY[pieces.size]; [...pieces.values()].forEach((p, i) => glide(p, l[i])); };
  const tell = (p, func) => p.f?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args: [] }), 'https://www.youtube-nocookie.com');
  const hear = p => { for (const q of pieces.values()) { const on = q === p; q.loud = on; if (q.f) tell(q, on ? 'unMute' : 'mute'); q.s.setAttribute('aria-pressed', on); q.s.textContent = on ? 'Sound on' : 'Sound'; q.n.classList.toggle('loud', on); } };
  const play = (p, loud) => {
    if (p.f) tell(p, 'playVideo'); else {
      p.f = el('iframe', { title: p.v.title, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowFullscreen: true, referrerPolicy: 'strict-origin-when-cross-origin', src: `https://www.youtube-nocookie.com/embed/${p.v.id}?autoplay=1&mute=${loud ? 0 : 1}&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}` });
      p.in.replaceChildren(p.f); p.s.hidden = false;
    }
    if (loud) hear(p);
  };
  const halt = p => { p.f = null; p.loud = false; p.s.hidden = true; p.s.setAttribute('aria-pressed', false); p.s.textContent = 'Sound'; p.n.classList.remove('loud'); const b = el('button', { type: 'button', className: 'play', ariaLabel: 'Play ' + p.v.title }, el('img', { src: `https://i.ytimg.com/vi/${p.v.id}/hqdefault.jpg`, alt: '', draggable: false })); b.onclick = () => play(p, true); p.in.replaceChildren(b); };
  const mark = () => $$('[data-v]').forEach(a => a.setAttribute('aria-current', pieces.has(a.dataset.v)));
  const drop = p => { p.n.remove(); pieces.delete(p.v.id); mark(); };
  const add = (id, b) => {
    const v = vids[id], p = { v, b: b ? [...b] : [.3, .25, .4, .5], f: null, loud: false }; p.sp = p.b.map((n, i) => new Spring(n, x => { p.b[i] = x; put(p); }, { r: .42, z: .82, rest: .0004 }));
    const grip = el('button', { type: 'button', className: 'grip', textContent: v.title, title: `${v.title}, ${v.by}` }), x = el('button', { type: 'button', className: 'x', textContent: '×', ariaLabel: 'Take away ' + v.title }), size = el('span', { className: 'size' });
    p.s = el('button', { type: 'button', className: 'snd', textContent: 'Sound', hidden: true, ariaLabel: 'Sound on ' + v.title }); p.in = el('div', { className: 'in' });
    const head = el('header', {}, grip, p.s, x); p.n = el('article', { className: 'vid' }, head, p.in, size); grip.setAttribute('aria-description', 'Arrow keys move it. Hold Shift to resize.');
    p.s.onclick = () => hear(p.loud ? null : p); x.onclick = () => { drop(p); say(v.title + ' is off the pad.'); };
    grip.onclick = () => { if (phone.matches) p.n.classList.toggle('big'); };
    grip.onkeydown = e => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!m || phone.matches) return; e.preventDefault(); const o = e.shiftKey ? 2 : 0; const b = p.sp.map(q => q.to); b[o] += m[0] * .04; b[o + 1] += m[1] * .04; fit(b); glide(p, b); };
    // Follows your hand exactly, gives a little at the edges, and keeps going when you throw it
    const hold = (t, o) => { let r, from; drag(t, { slop: 3, skip: '.x,.snd', start: () => { if (phone.matches) return false; grip.focus({ preventScroll: true }); r = pad.getBoundingClientRect(); from = [p.b[o], p.b[o + 1]]; pad.classList.add('busy'); p.n.classList.add('held'); p.n.style.zIndex = ++top; },
      move: (dx, dy) => { const lo = o ? [.2, .24] : [0, 0], hi = o ? [1 - p.b[0], 1 - p.b[1]] : [1 - p.b[2], 1 - p.b[3]]; [dx / r.width, dy / r.height].forEach((d, i) => p.sp[o + i].set(rubber(from[i] + d, lo[i], hi[i], .3))); },
      end: (vx, vy) => { pad.classList.remove('busy'); p.n.classList.remove('held'); const v = [vx / r.width, vy / r.height], b = [...p.b]; b[o] += o ? 0 : project(v[0], .99); b[o + 1] += o ? 0 : project(v[1], .99); fit(b); const vel = [0, 0, 0, 0]; vel[o] = v[0]; vel[o + 1] = v[1]; glide(p, b, vel); } }); };
    hold(head, 0); hold(size, 2); pieces.set(id, p); halt(p); p.n.style.zIndex = ++top; pad.append(p.n); put(p); mark(); if (!calm.matches) p.in.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,1.3,.4,1)' }); return p;
  };
  $('[data-z=play]').onclick = () => { if (!pieces.size) return say('Pick a video below first.'); pieces.forEach(p => play(p)); say(`Playing ${pieces.size}, all quiet. Tap Sound on the one you want to hear.`); };
  $('[data-z=stop]').onclick = () => { pieces.forEach(halt); say('All stopped.'); };
  $('[data-z=line]').onclick = () => pieces.size && line();
  const full = $('[data-z=full]'); if (!pad.requestFullscreen) full.hidden = true; full.onclick = () => pad.requestFullscreen().catch(() => say('This browser won’t fill the screen.'));
  $('.ztray').onclick = e => { const a = e.target.closest('[data-v]'); if (!a || e.metaKey || e.ctrlKey) return; e.preventDefault(); const p = pieces.get(a.dataset.v); if (p) { drop(p); return say(p.v.title + ' is off the pad.'); } if (pieces.size >= MAX) return say('Six is the most the pad holds. Take one away first.'); add(a.dataset.v); line(); say(vids[a.dataset.v].title + ' is on the pad.'); };
  $$('[data-vt]').forEach(b => { b.onclick = () => { $$('[data-vt]').forEach(q => q.setAttribute('aria-pressed', q === b)); $$('.ztray li').forEach(l => { l.hidden = b.dataset.vt !== 'All' && l.dataset.topic !== b.dataset.vt; }); }; });

  /* the tools */
  let ctx; const tick = (hz = 880, len = .05) => { try { ctx ??= new AudioContext(); ctx.resume(); const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz; g.gain.setValueAtTime(.35, ctx.currentTime); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + len); o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + len); } catch { /* no sound here */ } };
  // Timed from the clock, so the beat doesn't drift
  const run = (ms, each) => { const t0 = performance.now(); let n = 0, id; const go = () => { if (each(n++) === false) return stop(); id = setTimeout(go, Math.max(0, t0 + n * ms - performance.now())); }; go(); return () => clearTimeout(id); };
  const TOOLS = {
    beat: (art, out) => { const press = $('.press', art); return run(60000 / 110, n => { tick(n % 30 ? 760 : 1100); out.textContent = n + 1; if (!calm.matches) press.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(16px)', offset: .35 }, { transform: 'translateY(0)' }], 500); }); },
    five: (art, out) => run(1100, n => { const k = n % 10; art.classList.toggle('thrusting', k > 4); tick(k > 4 ? 520 : 760, .09); out.textContent = `${k % 5 + 1} ${k > 4 ? 'thrust' : 'back blow'}${k % 5 ? 's' : ''}`; if (!calm.matches) $(k > 4 ? '.thrust' : '.blow', art).animate(k > 4 ? [{ transform: 'none' }, { transform: 'translate(16px,-16px)' }, { transform: 'none' }] : [{ transform: 'rotate(26deg)' }, { transform: 'none' }, { transform: 'rotate(26deg)' }], 700); }),
    minute: (art, out) => { const ring = $('.ring', art); return run(1000, n => { const s = 60 - n; out.textContent = s === 60 ? '1:00' : '0:' + String(s).padStart(2, '0'); ring.style.strokeDashoffset = n / 60; if (!s) { tick(660, .5); out.textContent = 'Take it again'; return false; } }); },
  };
  $$('[data-tool] .tool .go').forEach(b => { const art = b.closest('.scene'), out = $('.count', art), rest = out.textContent, name = b.textContent;
    if (b.dataset.tool === 'time') { b.onclick = () => { out.textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); b.textContent = 'Mark it again'; }; return; }
    let on = false; b.onclick = () => { if (on) return stop(); stop(); out.textContent = rest; on = true; b.textContent = 'Stop'; art.classList.add('working'); let kill = () => {}; stop = () => { kill(); on = false; b.textContent = name; art.classList.remove('working', 'thrusting'); const r = $('.ring', art); if (r) r.style.strokeDashoffset = 0; if (out.textContent !== 'Take it again') out.textContent = rest; stop = () => {}; }; kill = TOOLS[b.dataset.tool](art, out); }; });
  if ('speechSynthesis' in window) { $$('.aloud').forEach(b => { b.hidden = false; b.onclick = () => { if (speechSynthesis.speaking) { speechSynthesis.cancel(); return; } const s = b.closest('.scene'), u = new SpeechSynthesisUtterance([$('h2', s).textContent, ...$$('li', s).map((l, i) => `Step ${i + 1}. ${l.textContent}`)].join('. ').replaceAll('911', 'nine one one')); u.lang = 'en-US'; u.rate = .92; u.onstart = () => { b.textContent = 'Stop reading'; }; u.onend = u.onerror = () => { b.textContent = 'Read it to me'; }; speechSynthesis.speak(u); }; }); addEventListener('pagehide', () => speechSynthesis.cancel()); }

  /* choosing what's happening */
  const show = id => { if (!sets[id] || id === scene) return; stop(); window.speechSynthesis?.cancel(); scene = id; $$('[data-scene]').forEach(b => b.setAttribute('aria-pressed', b.dataset.scene === id)); $$('.scene').forEach(s => { s.hidden = s.id !== 'zone-' + id; }); [...pieces.values()].forEach(drop); sets[id].forEach(v => add(v)); line(); };
  $$('[data-scene]').forEach(b => { b.onclick = () => { show(b.dataset.scene); history.replaceState(null, '', '#zone-' + b.dataset.scene); say(`${b.textContent}. ${pieces.size} videos are on the pad.`); }; });
  const fromHash = () => { const m = /^#zone-(\w+)$/.exec(location.hash); if (m && sets[m[1]]) { show(m[1]); root.scrollIntoView(); return true; } };
  if (!fromHash()) show('collapse'); addEventListener('hashchange', fromHash);
  const hush = () => $$('svg').forEach(s => { if (calm.matches) { s.setCurrentTime?.(2.5); s.pauseAnimations?.(); } else s.unpauseAnimations?.(); }); hush(); calm.addEventListener('change', hush);
  new IntersectionObserver(([e]) => root.classList.toggle('seen', e.isIntersecting)).observe(root);
}
