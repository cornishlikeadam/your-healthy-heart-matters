/* Take home. What's typed is kept on this device. Rules draw themselves across the page when a sheet comes out. */
import { calm, store } from './fluid.js';
import { NOTES, mins } from './pad.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], said = $('.takesaid'), KEY = 'heart-take-';
const inputs = a => $$('[data-k]', a), val = (n, v) => { if (n.type === 'checkbox') { if (v !== undefined) n.checked = !!v; return n.checked; } if (v !== undefined) n.value = v; return n.value; };
const keep = a => store.set(KEY + a.id, Object.fromEntries(inputs(a).map(n => [n.dataset.k, val(n)]).filter(x => x[1])));
const grow = t => { if (t.tagName === 'TEXTAREA') { t.style.height = ''; t.style.height = Math.max(t.offsetHeight, t.scrollHeight + 4) + 'px'; } };
const sheets = $$('.sheet'); let full = 0;
for (const a of sheets) {
  const had = store.get(KEY + a.id, {}); inputs(a).forEach(n => { if (n.dataset.k in had) val(n, had[n.dataset.k]); }); a.addEventListener('input', e => { grow(e.target); keep(a); }); $$('.takeacts [hidden]', a).forEach(b => { b.hidden = false; });
  $('[data-print]', a).onclick = () => print();
  $('[data-clear]', a).onclick = () => { if (!confirm('Erase everything you typed on this sheet?')) return; inputs(a).forEach(n => { val(n, n.type === 'checkbox' ? false : ''); n.style.height = ''; }); store.del(KEY + a.id); said.textContent = 'Erased.'; };
  const f = $('[data-fill]', a); if (f) f.onclick = () => { const n = (a.id === 'visit' ? visit : pressure)(a); inputs(a).forEach(grow); keep(a); said.textContent = n ? `Filled in from this device. Change anything you like.${full ? ` There was no room for ${full} more, so print this one, erase it and fill again.` : ''}` : 'Nothing is saved on this device yet. Save a reading, a question or a video note first.'; };
}
const date = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), put = (a, k, lines) => { const n = $(`[data-k="${k}"]`, a), old = n.value.split('\n').filter(Boolean), fresh = lines.filter(l => l && !old.includes(l)); n.value = [...old, ...fresh].join('\n').slice(0, 1500); return lines.filter(Boolean).length; };
function visit(a) {
  const bp = store.get('heart-bp', []).slice(-5).map(r => `${date(r.t)}: ${r.s}/${r.d}`), lb = store.get('heart-weight', []).slice(-2).map(w => `${date(w.d)}: ${w.lb} pounds`), asks = String(store.get('heart-book-6-2', '')).split('\n'), [stood, ask, next] = store.get('heart-visit', []);
  const notes = store.get(NOTES, []).map(n => `${n.title}${n.t ? ', ' + mins(n.t) : ''}: ${n.text}`);
  return put(a, 'q', [...asks, ask]) + put(a, 'r', [...bp, ...lb]) + put(a, 'v', [...notes, stood, next]);
}
// A row belongs to its day. Saved readings go in the row with that day, or the first empty one, and nothing already written moves to another day.
function pressure(a) {
  const days = new Map(), lines = s => s.split('\n').map(x => x.trim()).filter(Boolean); for (const r of store.get('heart-bp', [])) { const d = new Date(r.t), k = d.toDateString(); if (!days.has(k)) days.set(k, [date(r.t), [], []]); days.get(k)[d.getHours() < 12 ? 1 : 2].push(`${r.s}/${r.d}`); }
  const cells = Array.from({ length: 14 }, (_, i) => [0, 1, 2, 3].map(c => $(`[data-k="p${i}-${c}"]`, a))), all = [...days.values()], last = all.slice(-14); let rows = cells.map(r => r.map(n => n.value)); full = 0;
  const saved = r => !r[3].trim() && all.some(d => d[0] === r[0].trim() && [1, 2].every(c => lines(r[c]).every(x => d[c].includes(x)))) && !last.some(d => d[0] === r[0].trim()); // an older day we still have, with no note on it
  for (const d of last) {
    let row = rows.find(r => r[0].trim() === d[0]) || rows.find(r => r.every(v => !v.trim()));
    if (!row) { const i = rows.findIndex(saved); if (i < 0) { full++; continue; } rows.splice(i, 1); rows.push(row = ['', '', '', '']); }
    row[0] = d[0]; for (const c of [1, 2]) { const has = lines(row[c]), many = (l, x) => l.filter(y => y === x).length; for (const x of new Set(d[c])) for (let k = many(d[c], x) - many(has, x); k > 0; k--) has.push(x); row[c] = has.join('\n'); }
  }
  cells.forEach((r, i) => r.forEach((n, c) => { n.value = rows[i][c]; })); return last.length;
}
const links = $$('[data-sheet]'), art = $('.mailart');
function show(id, tap) {
  const a = sheets.find(s => s.id === id); if (!a) return; sheets.forEach(s => { s.hidden = s !== a; }); links.forEach(l => l.dataset.sheet === id ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')); inputs(a).forEach(grow); said.textContent = '';
  if (tap) { history.replaceState(null, '', (window.__PREVIEW_ROOT || '') + '/take/?sheet=' + id); if (matchMedia('(max-width:820px)').matches) a.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); }
  if (calm.matches) return; [...a.children].forEach((n, i) => n.animate([{ transform: `translateY(${40 + i * 14}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 560, delay: i * 50, easing: 'cubic-bezier(.2,.9,.2,1)', fill: 'backwards' }));
  $$('.ln input,.bx textarea,.grid tr', a).slice(0, 40).forEach((n, i) => n.animate([{ backgroundSize: '0 2px' }, { backgroundSize: '100% 2px' }], { duration: 700, delay: 200 + i * 45, easing: 'cubic-bezier(.4,0,.1,1)', fill: 'backwards' }));
  if (art) { $('.letter', art).animate([{ transform: 'none' }, { transform: 'translate(-96px,-34px) rotate(-14deg)', offset: .45 }, { transform: 'translate(-96px,-34px) rotate(-10deg)', offset: .75 }, { transform: 'none' }], { duration: 1900, easing: 'cubic-bezier(.3,.9,.3,1)' }); $('.flag', art).animate([{ transform: 'rotate(90deg)' }, { transform: 'rotate(-8deg)', offset: .6 }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.3,1.3,.4,1)' }); }
}
links.forEach(l => { l.onclick = e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); show(l.dataset.sheet, true); }; });
const from = () => location.hash.slice(1); show(sheets.some(s => s.id === from()) ? from() : sheets.find(s => !s.hidden).id); addEventListener('hashchange', () => show(from()));
