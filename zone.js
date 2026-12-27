/* The Emergency Zone. Pick what's happening: the picture, steps, tool and videos all change together. */
import { calm, el, store } from './fluid.js';
import { makePad, NOTES, mins } from './pad.js';
import { company } from './company.js';
const root = document.querySelector('#zone');
if (root) {
  const $ = (s, r = root) => r.querySelector(s), $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const said = $('.zsaid'), sets = JSON.parse($('#zscenes').textContent);
  const vids = Object.fromEntries($$('[data-v]').map(a => [a.dataset.v, { id: a.dataset.v, title: $('b', a).textContent, by: a.dataset.by, pic: a.dataset.pic }]));
  const say = t => { said.textContent = t; }; let scene = '', stop = () => {};
  root.classList.add('on');
  const pad = makePad(root, vids, JSON.parse($('#zties').textContent), say), { pieces, add, drop } = pad, MAX = pad.MAX;

  $('[data-z=play]').onclick = () => { if (!pieces.size) return say('Pick a video below first.'); pieces.forEach(p => pad.play(p)); say(`Playing ${pieces.size}, all quiet. Tap Sound on the one you want to hear.`); };
  $('[data-z=stop]').onclick = () => { pieces.forEach(pad.stop); say('All stopped.'); };
  $$('[data-arrange]').forEach(b => { b.onclick = () => { if (pieces.size) pad.arrange(b.dataset.arrange); }; });
  const full = $('[data-z=full]'), area = $('#pad'); if (!area.requestFullscreen) full.hidden = true; full.onclick = () => area.requestFullscreen().catch(() => say('This browser won’t fill the screen.'));
  $('.ztray').onclick = e => { const a = e.target.closest('[data-v]'); if (!a || e.metaKey || e.ctrlKey) return; e.preventDefault(); const p = pieces.get(a.dataset.v); if (p) { drop(p); pad.lay(); return say(p.v.title + ' is off the pad.'); } if (pieces.size >= MAX) return say('Six is the most the pad holds. Take one away first.'); add(a.dataset.v); pad.lay(); say(vids[a.dataset.v].title + ' is on the pad.'); };
  const search = $('#videoSearch');
  let category = 'All';
  function filter() {
    const query = search.value.trim().toLowerCase();
    let count = 0;
    for (const item of $$('.ztray li')) {
      const label = item.dataset.topic + ' ' + item.textContent;
      item.hidden = (category !== 'All' && item.dataset.topic !== category) || !label.toLowerCase().includes(query);
      if (!item.hidden) count++;
    }
    $('#matches').textContent = count ? count + ' found. Tap a video to add or remove it.' : 'No matches. Try All or a shorter word.';
    $('.ztray').scrollLeft = 0;
  }
  for (const button of $$('[data-vt]')) button.onclick = () => {
    category = button.dataset.vt;
    $$('[data-vt]').forEach(b => b.setAttribute('aria-pressed', b === button));
    filter();
  };
  search.oninput = filter;
  filter();

  /* keeping a list, and sending it to somebody */
  const key = 'heart-watch-v1', valid = ids => [...new Set(ids)].filter(id => Object.hasOwn(vids, id)).slice(0, MAX), params = new URLSearchParams(location.search);
  const choice = $$('[data-set]'), light = () => { const mix = l => [...l].sort().join(), now = mix(pad.list()), same = b => mix(b.dataset.list.split(',')) === now; choice.forEach(b => b.setAttribute('aria-pressed', same(b))); $$('[data-guide]').forEach(g => { g.hidden = !choice.some(b => b.dataset.set === g.dataset.guide && same(b)); }); $('#padLink').hidden = true; };
  pad.on('list', light);
  const replace = ids => { pad.set(ids); say(ids.length === 1 ? 'One video on the pad.' : ids.length + ' videos on the pad.'); };
  $('[data-pad=clear]').onclick = () => { pad.set([]); say('Choose a video below to begin.'); };
  $('[data-pad=save]').onclick = () => {
    if (!pieces.size) return say('Choose a video first.');
    try { localStorage.setItem(key, pad.list().join(',')); say('Saved on this device. Use Open saved to see the list again.'); } catch { say('This browser blocked saving. Copy the video link instead.'); }
  };
  $('[data-pad=load]').onclick = () => { let saved = []; try { saved = valid((localStorage.getItem(key) || '').split(',')); } catch { return say('This browser blocked access to saved videos.'); } if (!saved.length) return say('No videos saved here yet.'); replace(saved); };
  $('[data-pad=share]').onclick = async () => {
    if (!pieces.size) return say('Choose a video first.');
    const link = new URL((window.__PREVIEW_ROOT || '') + '/watch/', location.origin); link.searchParams.set('videos', pad.list().join(','));
    try { await navigator.clipboard.writeText(link.href); say('Video link copied. Your notes stay private.'); } catch { const f = $('#padLink'); f.hidden = false; f.value = link.href; f.select(); say('Copy the selected link.'); }
  };
  if (choice.length) {
    for (const b of choice) b.onclick = () => { replace(b.dataset.list.split(',')); history.replaceState(null, '', '?set=' + b.dataset.set); };
    const shared = valid((params.get('videos') || '').split(',')); replace(shared.length ? shared : (choice.find(b => b.dataset.set === params.get('set')) || choice[0]).dataset.list.split(','));
    if (Object.hasOwn(vids, params.get('look') || '')) { const id = params.get('look'); if (!pieces.has(id)) pad.set([id, ...pad.list()].slice(0, MAX)); pad.look(pieces.get(id)); }
    if (document.querySelector('#company')) company(root, pad, valid, say);
    /* the question sheet */
    const boxes = [...document.querySelectorAll('#takeaway label')].map(l => [l.firstChild.textContent, l.querySelector('textarea')]), kept = store.get('heart-visit', []);
    boxes.forEach(([, t], i) => { t.value = kept[i] || ''; t.oninput = () => store.set('heart-visit', boxes.map(b => b[1].value)); });
    const sheet = () => ['Your Healthy Heart Matters\nFor my next visit', ...boxes.map(([h, t]) => h + '\n' + (t.value.trim() || '\n______________________________\n')), ...[store.get(NOTES, []).map(n => `${n.title}${n.t ? ', at ' + mins(n.t) : ''}: ${n.text}`)].filter(n => n.length).map(n => 'My video notes\n' + n.join('\n')), 'My videos', ...pad.list().map(id => `${vids[id].title}, from ${vids[id].by}\nhttps://www.youtube.com/watch?v=${id}`)].join('\n\n');
    if (document.querySelector('#getSheet')) {
    document.querySelector('#getSheet').onclick = () => { const url = URL.createObjectURL(new Blob([sheet()], { type: 'text/plain;charset=utf-8' })); el('a', { href: url, download: 'My-heart-questions.txt' }).click(); setTimeout(() => URL.revokeObjectURL(url), 5000); };
    addEventListener('beforeprint', () => { document.querySelector('#paper').textContent = sheet(); }); document.querySelector('#printSheet').onclick = () => print();
    }
  }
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
  const show = id => { if (!sets[id] || id === scene) return; stop(); window.speechSynthesis?.cancel(); scene = id; $$('[data-scene]').forEach(b => b.setAttribute('aria-pressed', b.dataset.scene === id)); $$('.scene').forEach(s => { s.hidden = s.id !== 'zone-' + id; }); pad.set(sets[id]); };
  $$('[data-scene]').forEach(b => { b.onclick = () => { show(b.dataset.scene); history.replaceState(null, '', '#zone-' + b.dataset.scene); say(`${b.textContent}. ${pieces.size} videos are on the pad.`); }; });
  const fromHash = () => { if (choice.length) return; const m = /^#zone-(\w+)$/.exec(location.hash); if (m && sets[m[1]]) { show(m[1]); root.scrollIntoView(); return true; } };
  if (!choice.length && !fromHash()) show('collapse'); addEventListener('hashchange', fromHash);
  const hush = () => $$('svg').forEach(s => { if (calm.matches) { s.setCurrentTime?.(2.5); s.pauseAnimations?.(); } else s.unpauseAnimations?.(); }); hush(); calm.addEventListener('change', hush);
  new IntersectionObserver(([e]) => root.classList.toggle('seen', e.isIntersecting)).observe(root);
}
