// The site editor's engine. Pages are written in pages.js; Veola's changes are kept here, as data, and laid over the finished page.
// There are two copies: the draft she works on, and the live one visitors see. Nothing reaches visitors until she presses "Put it live".
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync, readdirSync, unlinkSync, existsSync } from 'node:fs';
import * as D from './db.js';
import { poster, wide } from './public/type.js';
import { WIDTHS, HEADS, BODIES } from './faces.js';

D.db.exec('CREATE TABLE IF NOT EXISTS version(id INTEGER PRIMARY KEY, kind TEXT, note TEXT, doc TEXT, at TEXT DEFAULT CURRENT_TIMESTAMP)');
export const MEDIA = `${D.dir}/media`; mkdirSync(MEDIA, { recursive: true });
const EMPTY = { words: {}, pics: {}, off: {}, order: {}, blocks: {}, heads: {}, pages: [], shut: [], menu: null, look: {} };
const own = (o, k) => Object.hasOwn(o, k) ? o[k] : undefined, plain = v => !!v && typeof v === 'object' && !Array.isArray(v);
const read = k => { try { return { ...structuredClone(EMPTY), ...JSON.parse(D.setting(k) || '{}') }; } catch { return structuredClone(EMPTY); } };
let live = read('site-live'), draft = D.setting('site-draft') ? read('site-draft') : structuredClone(live);
export const site = edit => edit ? draft : live;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const unesc = s => s.replace(/&(amp|lt|gt|quot|nbsp|#39|#x27);/g, (m, k) => ({ amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'", '#x27': "'" })[k]);
export const text = h => unesc(String(h).replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
// Where a link may go: a page here, a spot on the page, a website, an email or a phone number.
export function safeLink(s) { s = String(s ?? '').trim(); if (/[\s<>"'\\\x00-\x1f]/.test(s) || s.length > 1000) return ''; if (/^\/(?!\/)/.test(s) || /^#[\w-]+$/.test(s) || /^mailto:[^@]+@[^@]+$/i.test(s) || /^tel:\+?[\d().-]{3,20}$/i.test(s)) return s; try { return new URL(s).protocol === 'https:' ? s : ''; } catch { return ''; } }

/* Reading a page. Our own HTML is well formed, so a small reader is enough. */
const VOID = new Set(['area', 'br', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']), RAW = new Set(['script', 'style', 'textarea']);
export function parse(html) {
  const root = { tag: '', attrs: '', kids: [], a: 0, b: 0, c: html.length, d: html.length, up: null }, re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g; let at = root, m;
  while ((m = re.exec(html))) {
    if (!m[2]) continue; const tag = m[2].toLowerCase();
    if (m[1]) { let n = at; while (n && n.tag !== tag) n = n.up; if (!n || n === root) continue; n.c = m.index; n.d = re.lastIndex; at = n.up; continue; }
    const n = { tag, attrs: m[3], kids: [], a: m.index, b: re.lastIndex, c: re.lastIndex, d: re.lastIndex, up: at }; at.kids.push(n);
    if (VOID.has(tag) || /\/\s*$/.test(m[3])) continue;
    if (RAW.has(tag)) { const end = html.toLowerCase().indexOf('</' + tag, re.lastIndex); if (end < 0) break; n.c = end; n.d = html.indexOf('>', end) + 1; re.lastIndex = n.d; continue; }
    at = n;
  }
  return root;
}
const attr = (n, k) => { const m = new RegExp(`(?:^|\\s)${k}(?:="([^"]*)"|(?=\\s|$))`).exec(n.attrs); return m ? unesc(m[1] ?? '') : null; };
const has = (n, re) => re.test(attr(n, 'class') || '');

// Only plain formatting survives a save: bold, italics, line breaks, links.
export function clean(html, max = 6000) {
  html = String(html ?? '').slice(0, max * 3); const re = /<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g, open = []; let out = '', last = 0, m, mute = 0;
  const say = t => { if (!mute) out += esc(unesc(t.replace(/<!--[\s\S]*?-->/g, ''))); };
  while ((m = re.exec(html))) {
    say(html.slice(last, m.index)); last = re.lastIndex; const tag = m[2].toLowerCase(), t = { strong: 'b', em: 'i' }[tag] || tag;
    if (tag === 'script' || tag === 'style') { mute = Math.max(0, mute + (m[1] ? -1 : 1)); continue; } if (mute) continue;
    if (tag === 'br') { if (!m[1]) out += '<br>'; continue; }
    if (tag === 'div' || tag === 'p') { if (!m[1] && out && !out.endsWith('<br>')) out += '<br>'; continue; }
    if (!['b', 'i', 'a', 'span'].includes(t)) continue;
    if (m[1]) { const i = open.lastIndexOf(t); if (i < 0) continue; while (open.length > i) out += `</${open.pop()}>`; continue; }
    const n = { attrs: m[3] }, cls = attr(n, 'class'), keep = cls && /^(src|need|hint|em|fine)$/.test(cls) ? ` class="${cls}"` : '';
    if (t === 'a') { const to = safeLink(attr(n, 'href')); if (!to) continue; out += `<a${keep} href="${esc(to)}">`; } else if (t === 'span' && !keep) continue; else out += `<${t}${keep}>`;
    open.push(t);
  }
  say(html.slice(last)); while (open.length) out += `</${open.pop()}>`;
  return out.replace(/(<br>\s*)+$/, '').trim();
}

/* Finding what can be changed. A spot is named after its own first words, so the name holds even when the page around it moves. */
const SKIPTAG = new Set(['svg', 'script', 'style', 'iframe', 'textarea', 'select', 'canvas', 'noscript', 'input', 'template', 'time']);
// Things people wrote or lists she keeps on her desk. Those are changed on the desk, not here.
const DYNAMIC = /(^|\s)(trap|vh|said|conv|mine|asksyou|topicIntro|finder|ev|bulletin|past|ztray|byline|live-data)(\s|$)/, LETTER = /[\p{L}\p{N}]/u;
const HOOK = /(?:^|\s)(id|data-[\w-]+|role|aria-[\w-]+|style)(?==|\s|$)/, inline = n => ['a', 'b', 'strong', 'em', 'i', 'br', 'span'].includes(n.tag) && !HOOK.test(n.attrs) && !has(n, /(^|\s)(go|more|play|initial)(\s|$)/) && n.kids.every(inline);
const runs = (html, n) => { const r = []; let p = n.b; for (const k of [...n.kids, { a: n.c, d: n.c }]) { const s = html.slice(p, k.a); if (LETTER.test(unesc(s.replace(/<!--[\s\S]*?-->/g, '')))) { const lead = s.length - s.trimStart().length; r.push([p + lead, p + s.trimEnd().length]); } p = k.d; } return r; };
export function spots(html, root = parse(html)) {
  const list = [], seen = new Map(), name = s => { const k = createHash('sha1').update(s).digest('hex').slice(0, 10), n = seen.get(k) || 0; seen.set(k, n + 1); return n ? `${k}.${n}` : k; };
  const add = (kind, n, a, b, src) => { const was = html.slice(a, b); list.push({ kind, n, a, b, was, key: name(kind + src), locked: /href="tel:911"/.test(kind === 'loose' ? '' : html.slice(n.a, n.d)) }); };
  const walk = n => {
    if (SKIPTAG.has(n.tag) || has(n, DYNAMIC) || attr(n, 'aria-hidden') === 'true' || attr(n, 'data-count') !== null) return;
    if (n.tag === 'img') { const s = attr(n, 'src') || ''; if (/^\/(img|media)\//.test(s)) add('pic', n, n.a, n.d, s); return; }
    if (has(n, /(^|\s)poster(\s|$)/)) { const vh = n.kids.find(k => has(k, /(^|\s)vh(\s|$)/)); add('poster', n, n.a, n.d, vh ? html.slice(vh.b, vh.c) : ''); return; }
    const r = n.up ? runs(html, n) : []; if (r.length && n.kids.every(inline)) { const i = html.slice(n.b, n.c), a = n.b + i.length - i.trimStart().length; add('words', n, a, n.b + i.trimEnd().length, i.trim()); return; }
    for (const [a, b] of r) add('loose', n, a, b, html.slice(a, b)); n.kids.forEach(walk);
  };
  walk(root); return list;
}
const linesOf = (html, n) => parse(html.slice(n.a, n.d)).kids[0].kids.filter(k => has(k, /(^|\s)pl(\s|$)/)).map(k => { const raw = html.slice(n.a + k.b, n.a + k.c); return [unesc(raw.replace(/<[^>]*>/g, '')).replace(/\u00a0/g, ' '), +(/font-stretch:(\d+)/.exec(k.attrs)?.[1] || 100)]; });
// A headline is a stack of lines, each filling the same width. New lines get a stretch that suits their length.
export function headline(lines, tag, cls, face) {
  lines = lines.filter(l => l[0]); let h = poster(lines, tag, cls); if (!own(WIDTHS, face)) return h;
  const w = WIDTHS[face]; let i = 0; return h.replace(/--k:[\d.]+/g, () => `--k:${(100 / Math.max(1.6, [...lines[i++][0]].reduce((n, c) => n + (w[c] ?? 700) / 1000 - .01, 0)) * .985).toFixed(3)}`);
}
const fit = t => Math.round(Math.min(146, Math.max(56, 158 - [...t].length * 7.5)));
const setAttr = (tag, k, v) => { const re = new RegExp(`(\\s)${k}="[^"]*"`), s = `${k}="${esc(v)}"`; return re.test(tag) ? tag.replace(re, (m, sp) => sp + s) : tag.replace(/\s*\/?>$/, ` ${s}>`); };
const cut = (html, from, to, reps) => { let out = '', p = from; for (const r of reps.filter(r => r.a >= from && r.b <= to).sort((x, y) => x.a - y.a || x.b - y.b)) { if (r.a < p) continue; out += html.slice(p, r.a) + r.s; p = r.b; } out += html.slice(p, to);
  // Words she cleared take their empty wrapper with them, so no bare bullet is left behind.
  if (out.includes('<!--x-->')) { for (let was = ''; was !== out;) { was = out; out = out.replace(/<(li|blockquote|details|dl|div|ul|ol|p|aside)\b(?![^>]*\sid=)[^>]*>(?:\s|<!--x-->)*<!--x-->(?:\s|<!--x-->)*<\/\1>/g, '<!--x-->'); } out = out.replaceAll('<!--x-->', ''); }
  return out; };
const DROP = new Set(['li', 'p', 'h2', 'h3', 'h4', 'dt', 'dd', 'a', 'summary', 'b', 'span', 'figcaption', 'blockquote']);

/* Laying her changes over a page */
export function overlay(path, html, doc, edit, root = parse(html)) {
  const words = own(doc.words, path) || {}, pics = own(doc.pics, path) || {}, face = doc.look.head, reps = [];
  if (!edit && !Object.keys(words).length && !Object.keys(pics).length && !own(WIDTHS, face)) return reps;
  const safe = w => w.plain ? esc(w.h) : w.h; // headline words are kept as plain text, so they are never put in as code
  for (const s of spots(html, root)) {
    const w = s.locked ? undefined : own(words, s.key), p = own(pics, s.key), tag = html.slice(s.n.a, s.n.b), mark = edit ? ` data-w="${s.key}" data-kind="${s.kind}"${s.locked ? ' data-locked' : ''}${w || p ? ' data-changed' : ''}` : '';
    const into = t => mark ? t.replace(/\s*\/?>$/, mark + '>') : t;
    if (s.kind === 'pic') { if (!p && !edit) continue; let t = tag; if (p) { t = setAttr(setAttr(t, 'src', p.src), 'alt', p.alt || ''); if (p.w && p.h) t = setAttr(setAttr(t, 'width', p.w), 'height', p.h); } reps.push({ a: s.a, b: s.b, s: into(t) }); continue; }
    if (s.kind === 'poster') {
      if (!w && !edit && !own(WIDTHS, face)) continue; const was = linesOf(html, s.n), lines = w ? w.h.split('\n').map(t => [t, was.find(l => l[0] === t)?.[1] || fit(t)]) : was;
      let h = lines.some(l => l[0]) ? headline(lines, s.n.tag, (attr(s.n, 'class') || '').replace(/^poster\s*/, ''), face) : ''; if (!h && edit) h = `<${s.n.tag} class="poster empty">(empty headline)</${s.n.tag}>`;
      reps.push({ a: s.a, b: s.b, s: mark ? h.replace(/^<[^>]*>/, m => into(m)) : h }); continue;
    }
    if (s.kind === 'loose') { if (w || edit) reps.push({ a: s.a, b: s.b, s: edit ? `<span${mark}>${w ? safe(w) : s.was}</span>` : safe(w) }); continue; }
    if (w && !w.h && !edit && DROP.has(s.n.tag) && !HOOK.test(s.n.attrs)) { reps.push({ a: s.n.a, b: s.n.d, s: '<!--x-->' }); continue; }
    if (w?.to && s.n.tag === 'a') reps.push({ a: s.n.a, b: s.n.b, s: into(setAttr(tag, 'href', w.to)) }); else if (edit) reps.push({ a: s.n.a, b: s.n.b, s: into(tag) });
    if (w) reps.push({ a: s.a, b: s.b, s: safe(w) });
  }
  return reps;
}

/* The parts she can add */
export const KINDS = { words: 'Words', picture: 'Big picture', quote: 'Quote', list: 'List', video: 'YouTube video', button: 'Button' }, TONES = ['white', 'soft', 'bright', 'dark'];
const paras = h => h.split(/(?:<br>\s*){2,}/).map(p => clean(p)).filter(Boolean).map(p => `<p>${p}</p>`).join('');
const cap = (b, tag, face) => b.head ? headline(b.head.split('\n').map(t => [t, fit(t)]), tag, '', face) : '';
const photo = b => b.src ? `<img src="${esc(b.src)}" alt="${esc(b.alt)}"${b.w && b.h ? ` width="${b.w}" height="${b.h}"` : ''} loading="lazy">` : '';
const press = b => b.label && b.to ? `<p class="acts"><a class="go" href="${esc(b.to)}">${esc(b.label)}</a></p>` : '';
export function block(b, tag, face, edit) {
  const h = cap(b, tag, face), body = {
    words: () => `<div>${h}</div><div class="with${b.src ? ' pictured' : ''}">${photo(b)}<div>${paras(b.html || '')}${press(b)}</div></div>`,
    picture: () => `${h ? `<div>${h}</div>` : ''}<figure>${photo(b)}${b.cap ? `<figcaption>${esc(b.cap)}</figcaption>` : ''}</figure>`,
    quote: () => `<blockquote><p>${clean(b.html || '')}</p>${b.who ? `<footer class="by">${esc(b.who)}</footer>` : ''}</blockquote>`,
    list: () => `<div>${h}</div><ul>${(b.items || []).map(i => `<li>${clean(i)}</li>`).join('')}</ul>`,
    video: () => `<div>${h}</div>${b.yt ? `<div class="vid" style="background-image:url(https://i.ytimg.com/vi/${b.yt}/hqdefault.jpg)"><a class="play" data-yt="${b.yt}" href="https://www.youtube.com/watch?v=${b.yt}" aria-label="Play ${esc(text(b.head || '') || 'the video')}"></a></div>` : ''}`,
    button: () => `<div>${h}</div>${press(b)}`,
  }[b.kind]();
  return `<section class="made made-${b.kind} tone-${TONES.includes(b.tone) ? b.tone : 'white'}"${edit ? ` data-s="${b.id}" data-own="${b.kind}"` : ''}>${body}${edit && !text(body) && !b.src && !b.yt ? '<p class="emptypart">This part is empty. Press it to fill it in.</p>' : ''}</section>`;
}
const partKey = (n, seen) => { const k = attr(n, 'id') || (attr(n, 'class') || n.tag).trim().split(/\s+/)[0], i = seen.get(k) || 0; seen.set(k, i + 1); return i ? `${k}-${i + 1}` : k; };
// The way to call for help always stays on the page.
const FIXED = (path, key) => path === '/emergency' && key === 'zone';
export function dress(path, html, doc, edit) {
  const off = own(doc.off, path) || [], order = own(doc.order, path) || [], mine = own(doc.blocks, path) || [], face = doc.look.head;
  if (!edit && !off.length && !order.length && !mine.length && !own(doc.words, path) && !own(doc.pics, path) && !own(WIDTHS, face)) return html;
  const root = parse(html), reps = overlay(path, html, doc, edit, root), seen = new Map(), parts = [], rest = [];
  const shown = (n, key) => {
    // Hidden means gone: visitors and search engines don't get the words either.
    if (!edit && off.includes(key) && !FIXED(path, key)) { for (let i = reps.length; i--;) if (reps[i].a >= n.a && reps[i].b <= n.d) reps.splice(i, 1); reps.push({ a: n.a, b: n.d, s: '' }); return; }
    const r = reps.find(r => r.a === n.a && r.b === n.b), t = r ? r.s : html.slice(n.a, n.b), extra = (edit ? ` data-s="${key}"` : '') + (off.includes(key) && !FIXED(path, key) ? ' data-off' : ''); if (!extra) return; const s = t.replace(/>$/, extra + '>'); if (r) r.s = s; else reps.push({ a: n.a, b: n.b, s }); };
  const called = n => { const h = html.slice(n.a, n.d), t = /<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/.exec(h)?.[1] || ''; return (text(/class="vh">([^<]*)/.exec(t)?.[1] || t) || text(h.replace(/<svg[\s\S]*?<\/svg>/g, '')).slice(0, 40) || 'A part with no words').slice(0, 60); };
  for (const n of root.kids) {
    // An empty tray a script fills in later isn't a part, so it isn't offered and always stays.
    if (!['section', 'div', 'article'].includes(n.tag) || attr(n, 'hidden') !== null) { rest.push(html.slice(n.a, n.d)); continue; } const key = partKey(n, seen); shown(n, key); const p = { key, name: called(n), n, fixed: FIXED(path, key) }; parts.push(p);
    if (has(n, /(^|\s)run(\s|$)/)) { p.name = 'The story line'; p.inside = n.kids.filter(k => k.tag === 'section').map(k => { const kk = partKey(k, seen); shown(k, kk); return { key: kk, name: called(k) }; }); }
  }
  const all = [...parts, ...mine.map(b => ({ key: b.id, name: text((b.head || b.html || '').replace(/\n/g, ' ')).slice(0, 60) || KINDS[b.kind], b }))], by = new Map(all.map(p => [p.key, p])), line = order.filter(k => by.has(k));
  all.forEach((p, i) => { if (line.includes(p.key)) return; const before = all.slice(0, i).reverse().find(q => line.includes(q.key)); line.splice(before ? line.indexOf(before.key) + 1 : 0, 0, p.key); });
  const first = !parts.some(p => !off.includes(p.key) && /<h1[\s>]/.test(html.slice(p.n.a, p.n.d))); let titled = false;
  const out = line.map(k => { const p = by.get(k); if (!p.b) return cut(html, p.n.a, p.n.d, reps); if (off.includes(k) && !edit) return ''; const tag = first && !titled && p.b.head ? (titled = true, 'h1') : 'h2', h = block(p.b, tag, face, edit); return off.includes(k) ? h.replace('<section', '<section data-off') : h; }).join('\n') + rest.join('');
  if (!edit) return out;
  const list = line.map(k => { const { key, name, fixed, inside, b } = by.get(k); return { key, name, fixed, off: off.includes(key), inside: inside?.map(i => ({ ...i, off: off.includes(i.key) })), block: b }; });
  const live = new Set(spots(html, root).map(s => s.key)), lost = Object.entries(own(doc.words, path) || {}).filter(([k]) => !live.has(k)).map(([k, v]) => ({ key: k, h: v.plain ? v.h.replace(/\n/g, ' ') : text(v.h) }));
  return out + `<script type="application/json" id="parts">${JSON.stringify({ parts: list, lost }).replace(/</g, '\\u003c')}</script>`;
}
// The strip at the top and bottom is shared by every page.
export const shared = (html, doc, edit) => { const reps = overlay('*', html, doc, edit); return reps.length ? cut(html, 0, html.length, reps) : html; };

/* Colours, type and shapes */
const HEX = /^#[0-9a-f]{6}$/i, lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((n, c, i) => n + c * [.2126, .7152, .0722][i], 0);
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
export const NOW = { dark: '#111111', bright: '#ff2b2b', deep: '#c1121f', link: '#1f6fd6', soft: '#f2f2f2', ground: '#ffffff' };
export const COLORS = { dark: 'Dark parts and buttons', bright: 'Bright color', deep: 'Deep color for headlines', link: 'Links and small touches', soft: 'Soft background', ground: 'Page background' };
export const SETS = {
  now: { name: 'Red, black, white', ...NOW },
  first: { name: 'Teal and apricot', dark: '#005057', bright: '#ffb489', deep: '#a23a70', link: '#1d5fa8', soft: '#e4f7f3', ground: '#ffffff' },
  night: { name: 'Navy and coral', dark: '#14264a', bright: '#ff9c85', deep: '#8f2f45', link: '#1b5fb8', soft: '#eef3fb', ground: '#ffffff' },
  garden: { name: 'Garden green', dark: '#17402f', bright: '#a9dd7e', deep: '#2c6a3f', link: '#1d5f8a', soft: '#eef6ea', ground: '#ffffff' },
  plum: { name: 'Plum and rose', dark: '#3a1740', bright: '#f3a8c8', deep: '#8a2a63', link: '#3f56b5', soft: '#f8eff6', ground: '#ffffff' },
};
// Pairs that sit on each other somewhere on the site. 4.5 is the WCAG level for reading text.
export function hard(look) {
  const c = { ...NOW, ...look.colors }, bad = [];
  for (const [a, b, why] of [['dark', 'ground', 'The dark color and the page background'], ['dark', 'soft', 'The dark color and the soft background'], ['bright', 'dark', 'The bright color and the dark color'], ['deep', 'ground', 'The deep color and the page background'], ['deep', 'soft', 'The deep color and the soft background'], ['link', 'ground', 'The link color and the page background'], ['link', 'soft', 'The link color and the soft background']]) if (contrast(c[a], c[b]) < (a === 'link' && b === 'soft' ? 4 : 4.5)) bad.push(why);
  if (contrast(c.dark, '#ffffff') < 4.5) bad.push('White words on the dark color'); return bad;
}
export const SIZES = { 1: 'As it is', 1.12: 'Bigger', 1.25: 'Biggest' }, SHAPES = { leaf: 'Leaf', round: 'Round', square: 'Square' };
export function style(doc) {
  const l = doc.look, c = l.colors || {}, v = []; if (c.dark) v.push(`--ink:${c.dark}`, `--teal:${c.dark}`); if (c.bright) v.push(`--apricot:${c.bright}`, `--pink:${c.bright}`); if (c.deep) v.push(`--berry:${c.deep}`); if (c.link) v.push(`--blue:${c.link}`); if (c.soft) v.push(`--mist:${c.soft}`); if (c.ground) v.push(`--ground:${c.ground}`);
  const s = [own(HEADS, l.head)?.css, own(BODIES, l.body)?.css, v.length ? `:root{${v.join(';')}}` : '', c.link ? `:is(.hero,.sim,.forwho,.mhead,footer) .src,.zone .src,.lib .src{color:color-mix(in srgb,${c.link} 40%,#fff)}` : ''];
  if (+l.size > 1) s.push(`body{font-size:${20 * l.size}px}.fine,footer{font-size:${17 * l.size}px}.src{font-size:${16 * l.size}px}.r p{font-size:${22 * l.size}px}h3{font-size:${23 * l.size}px}`);
  if (l.shape === 'round') s.push('.go,.go:hover{border-radius:99px}'); if (l.shape === 'square') s.push('.go,.go:hover{border-radius:4px}');
  const css = s.filter(Boolean).join(''); return css ? `<style>${css}</style>` : '';
}

/* Pages and the menu. The first five in the bar; the rest under More. */
export const menu = (nav, prime, doc) => {
  const all = [...nav.map(([h, t]) => ({ h, t: unesc(t), at: prime.includes(h) ? 'bar' : 'more' })), ...doc.pages.map(p => ({ h: p.path, t: p.name, at: 'more', mine: true }))], set = new Map((doc.menu || []).map((m, i) => [m.h, { ...m, i }]));
  return all.map((m, i) => { const s = set.get(m.h); return { ...m, t: s?.t || m.t, at: s?.at || m.at, i: s ? s.i : 100 + i }; }).sort((a, b) => a.i - b.i).filter(m => !doc.shut.includes(m.h) || m.at === 'off').map(({ i, ...m }) => m);
};
export const pageAt = (doc, path) => doc.pages.find(p => p.path === path);
export const shut = (doc, path) => doc.shut.includes(path);
export const slug = s => '/' + String(s).normalize('NFD').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50).replace(/-+$/, '');

/* Pictures. Checked by their first bytes, never by their name. */
export const kindOf = b => b.length < 16 ? null : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'jpg' : b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? 'png' : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : null;
export function keepPicture(b) { const k = kindOf(b); if (!k) return null; const name = createHash('sha256').update(b).digest('hex').slice(0, 20) + '.' + k; writeFileSync(`${MEDIA}/${name}`, b); return '/media/' + name; }
export const isMedia = p => /^\/media\/[0-9a-f]{20}\.(jpg|png|webp)$/.test(p);
export const pictures = () => readdirSync(MEDIA).filter(f => isMedia('/media/' + f)).map(f => '/media/' + f);
const okPic = s => /^\/img\/[\w-]+\.(jpg|png|webp)$/.test(s) || (isMedia(s) && existsSync(`${MEDIA}/${s.slice(7)}`));

/* Saving. Every step can be undone, and every version put live is kept. */
const store = () => D.setSetting('site-draft', JSON.stringify(draft));
let last = { note: '', at: 0 };
function step(next, note) {
  if (JSON.stringify(next).length > 1.5e6) return 'The site is holding too much. Take something off first.'; if (same(next, draft)) return null;
  const now = Date.now(); if (!(note === last.note && now - last.at < 45e3)) { D.run("INSERT INTO version(kind,note,doc) VALUES('undo',?,?)", note, JSON.stringify(draft)); D.run("DELETE FROM version WHERE kind='undo' AND id NOT IN (SELECT id FROM version WHERE kind='undo' ORDER BY id DESC LIMIT 100)"); }
  last = { note, at: now }; draft = next; store(); return null;
}
// An older copy may use a picture she has deleted since. It comes back without that picture, not with a broken one.
const mend = doc => { for (const [path, l] of Object.entries(doc.pics)) { for (const [k, p] of Object.entries(l)) if (!okPic(p.src)) delete l[k]; if (!Object.keys(l).length) delete doc.pics[path]; } for (const l of Object.values(doc.blocks)) for (const b of l) if (b.src && !okPic(b.src)) for (const k of ['src', 'alt', 'w', 'h']) delete b[k]; return doc; };
const versions = () => D.all("SELECT id, note, at FROM version WHERE kind='live' ORDER BY id DESC");
export const state = (nav, prime) => ({ dirty: !same(draft, live), undo: D.one("SELECT count(*) AS n FROM version WHERE kind='undo'").n, look: draft.look, now: NOW, colors: COLORS, sets: SETS, sizes: SIZES, shapes: SHAPES, fonts: { head: HEADS, body: BODIES }, menu: menu(nav, prime, { ...draft, shut: [] }), pages: draft.pages, shut: draft.shut, heads: draft.heads, kinds: KINDS, tones: TONES, versions: versions(), pictures: ['/img/veola-cut.webp', '/img/veola-face.jpg', '/img/veola.jpg', '/img/heart-logo.png', ...pictures()] });
const line = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n), rows = (s, n) => String(s ?? '').split('\n').map(l => line(l, 60)).filter(Boolean).slice(0, n).join('\n');
const num = v => { v = Math.round(+v); return v > 0 && v < 20000 ? v : 0; };
const youtube = s => /(?:youtu\.be\/|[?&]v=|\/(?:live|shorts|embed)\/)([\w-]{11})(?![\w-])/.exec(String(s))?.[1] || (/^[\w-]{11}$/.test(s) ? s : '');
function shape(b, id) {
  const o = { id, kind: b.kind, tone: TONES.includes(b.tone) ? b.tone : 'white', head: rows(b.head, 5) };
  if (b.src) { if (!okPic(b.src)) return 'That picture isn’t on the site yet. Add it first.'; Object.assign(o, { src: b.src, alt: line(b.alt, 200), w: num(b.w), h: num(b.h) }); }
  if (b.html) o.html = clean(b.html, 12000); if (b.who) o.who = line(b.who, 80); if (b.cap) o.cap = line(b.cap, 200);
  if (b.items) o.items = (Array.isArray(b.items) ? b.items : []).slice(0, 40).map(i => clean(i, 500)).filter(Boolean);
  if (b.label) o.label = line(b.label, 60); if (b.to) { o.to = safeLink(b.to); if (!o.to) return 'That link won’t work. Use a page here, like /coaching, or a full link that starts with https://'; }
  if (b.yt) { o.yt = youtube(b.yt); if (!o.yt) return 'That doesn’t look like a YouTube link.'; } return o;
}
const RESERVED = /^\/(admin|demo|media|img|fonts|take|watch|ask|today|call|contact|subscribe|members|meet|events|sitemap|robots|index|preview|404)(\/|$)/;
// One change at a time. Answers with an error in plain words, or null when it's saved.
export function change(op, known) {
  if (!plain(op)) return 'That didn’t come through. Try again.'; const d = structuredClone(draft), path = String(op.path ?? ''), key = String(op.key ?? ''), real = path === '*' || known.includes(path) || !!pageAt(d, path);
  const slot = (o, k, v) => { if (!own(o, k)) Object.defineProperty(o, k, { value: v, writable: true, enumerable: true, configurable: true }); return o[k]; }, tidy = (o, k) => { if (own(o, k) && !Object.keys(o[k]).length) delete o[k]; };
  const pageOps = ['words', 'pic', 'hide', 'order', 'block', 'unblock', 'reset', 'title', 'shut']; if (pageOps.includes(op.do) && !real) return 'That page isn’t here any more.';
  switch (op.do) {
    case 'words': {
      if (!/^[0-9a-f]{10}(\.\d+)?$/.test(key)) return 'Those words can’t be found. Reload the page.'; const w = slot(d.words, path, {});
      if (op.back) delete w[key]; else { const v = op.kind === 'poster' ? { h: rows(op.h, 8), plain: 1 } : { h: clean(op.h) }; if (op.to) { v.to = safeLink(op.to); if (!v.to) return 'That link won’t work. Use a page here, like /coaching, or a full link that starts with https://'; } w[key] = v; } tidy(d.words, path); return step(d, `words ${path} ${key}`);
    }
    case 'pic': { if (!/^[0-9a-f]{10}(\.\d+)?$/.test(key)) return 'That picture can’t be found. Reload the page.'; const p = slot(d.pics, path, {}); if (op.back) delete p[key]; else { if (!okPic(op.src)) return 'Add the picture first.'; p[key] = { src: op.src, alt: line(op.alt, 200), w: num(op.w), h: num(op.h) }; } tidy(d.pics, path); return step(d, `picture ${path} ${key}`); }
    case 'hide': { if (FIXED(path, key)) return 'This part shows people how to get help, so it stays.'; const o = slot(d.off, path, []), i = o.indexOf(key); if (i < 0) o.push(key.slice(0, 80)); else o.splice(i, 1); tidy(d.off, path); return step(d, `part ${path} ${key} ${Date.now()}`); }
    case 'order': { if (!Array.isArray(op.keys)) return 'Try that again.'; Object.defineProperty(d.order, path, { value: [...new Set(op.keys.map(k => String(k).slice(0, 80)))].slice(0, 200), writable: true, enumerable: true, configurable: true }); return step(d, `order ${path} ${Date.now()}`); }
    case 'block': {
      if (!plain(op.block) || !own(KINDS, op.block.kind)) return 'Pick what kind of part to add.'; const l = slot(d.blocks, path, []), i = l.findIndex(b => b.id === op.block.id); if (i < 0 && l.length >= 60) return 'This page has 60 added parts. Make a new page for more.';
      const id = i < 0 ? 'b' + createHash('sha1').update(String(Math.random()) + Date.now()).digest('hex').slice(0, 9) : l[i].id, b = shape(op.block, id); if (typeof b === 'string') return b; if (i < 0) { l.push(b); if (Array.isArray(op.keys)) d.order = { ...d.order, [path]: op.keys.map(k => k === 'new' ? id : String(k).slice(0, 80)).slice(0, 200) }; } else l[i] = b; op.id = id; return step(d, `part ${path} ${id}`);
    }
    case 'unblock': { const l = own(d.blocks, path) || [], i = l.findIndex(b => b.id === key); if (i < 0) return 'That part is already gone.'; l.splice(i, 1); tidy(d.blocks, path); if (own(d.off, path)) { d.off[path] = d.off[path].filter(k => k !== key); tidy(d.off, path); } return step(d, `part gone ${key}`); }
    case 'reset': for (const k of ['words', 'pics', 'off', 'order', 'heads']) delete d[k][path]; return step(d, `reset ${path} ${Date.now()}`);
    case 'title': { const t = line(op.title, 90), s = line(op.desc, 220); if (t || s) d.heads[path] = { title: t, desc: s }; else delete d.heads[path]; return step(d, `title ${path}`); }
    case 'shut': { if (['/', '/emergency'].includes(path)) return path === '/' ? 'The front page has to stay.' : 'The Emergency Zone has to stay. Somebody may need it.'; const i = d.shut.indexOf(path); if (i < 0) d.shut.push(path); else d.shut.splice(i, 1); return step(d, `page ${path} ${Date.now()}`); }
    case 'page': { const name = line(op.name, 40), to = slug(name); if (name.length < 2 || to.length < 3) return 'Give the page a name first.'; if (d.pages.length >= 60) return 'That’s 60 pages. Take one off first.'; if (known.includes(to) || RESERVED.test(to) || pageAt(d, to)) return 'There’s already a page with that name. Try another.'; d.pages.push({ path: to, name }); d.blocks[to] = [{ id: 'b' + createHash('sha1').update(to + Date.now()).digest('hex').slice(0, 9), kind: 'words', tone: 'white', head: rows(name, 1), html: '' }]; op.id = to; return step(d, `new page ${to}`); }
    case 'unpage': { const i = d.pages.findIndex(p => p.path === path); if (i < 0) return 'Only pages you made can be deleted. You can turn this one off instead.'; d.pages.splice(i, 1); for (const k of ['words', 'pics', 'off', 'order', 'heads', 'blocks']) delete d[k][path]; d.shut = d.shut.filter(p => p !== path); if (d.menu) d.menu = d.menu.filter(m => m.h !== path); return step(d, `page gone ${path}`); }
    case 'menu': { if (!Array.isArray(op.menu)) return 'Try that again.'; const seen = new Set(), m = op.menu.filter(x => plain(x) && (known.includes(x.h) || pageAt(d, x.h)) && !seen.has(x.h) && seen.add(x.h)).map(x => ({ h: x.h, t: line(x.t, 40), at: ['bar', 'more', 'off'].includes(x.at) ? x.at : 'more' })); if (m.some(x => !x.t)) return 'Every menu link needs a name.'; if (m.filter(x => x.at === 'bar').length > 6) return 'The top bar holds six links. Move one under More.'; if (m.some(x => x.h === '/emergency' && x.at === 'off')) return 'The Emergency Zone stays in the menu.'; d.menu = m; return step(d, 'menu'); }
    case 'look': {
      const l = { ...d.look }; if (plain(op.colors)) { l.colors = {}; for (const k of Object.keys(COLORS)) { const c = own(op.colors, k); if (c && HEX.test(c) && c.toLowerCase() !== NOW[k]) l.colors[k] = c.toLowerCase(); } if (!Object.keys(l.colors).length) delete l.colors; }
      for (const [k, set, base] of [['head', HEADS, 'anybody'], ['body', BODIES, 'anek'], ['size', SIZES, '1'], ['shape', SHAPES, 'leaf']]) if (op[k] !== undefined) { if (!own(set, String(op[k]))) return 'Pick one from the list.'; if (String(op[k]) === base) delete l[k]; else l[k] = k === 'size' ? +op[k] : op[k]; }
      const bad = hard(l); if (bad.length) return `Too close to read easily: ${bad[0].charAt(0).toLowerCase() + bad[0].slice(1)}. Pick one lighter or one darker.`; d.look = l; return step(d, 'look');
    }
    case 'undo': { const v = D.one("SELECT * FROM version WHERE kind='undo' ORDER BY id DESC LIMIT 1"); if (!v) return 'There’s nothing left to undo.'; draft = mend({ ...structuredClone(EMPTY), ...JSON.parse(v.doc) }); D.run('DELETE FROM version WHERE id=?', v.id); last = { note: '', at: 0 }; store(); return null; }
    case 'live': { if (same(draft, live)) return 'Everything is already live.'; if (!versions().length) D.run("INSERT INTO version(kind,note,doc) VALUES('live','How it was at the start',?)", JSON.stringify(live)); D.run("INSERT INTO version(kind,note,doc) VALUES('live',?,?)", line(op.note, 80) || 'Put live', JSON.stringify(draft)); live = structuredClone(draft); D.setSetting('site-live', JSON.stringify(live)); last = { note: '', at: 0 }; D.run("DELETE FROM version WHERE kind='live' AND id NOT IN (SELECT id FROM version WHERE kind='live' ORDER BY id DESC LIMIT 60) AND id<>(SELECT min(id) FROM version WHERE kind='live')"); return null; }
    case 'throw': return step(structuredClone(live), `back to live ${Date.now()}`);
    case 'version': { const v = D.one("SELECT * FROM version WHERE kind='live' AND id=?", +op.id || 0); return v ? step(mend({ ...structuredClone(EMPTY), ...JSON.parse(v.doc) }), `version ${v.id} ${Date.now()}`) : 'That version is gone.'; }
    case 'unpicture': { if (!isMedia(op.src)) return 'That picture comes with the site.'; if ([draft, live].some(x => JSON.stringify(x).includes(op.src))) return 'That picture is still on a page. Swap it there first.'; if (existsSync(`${MEDIA}/${op.src.slice(7)}`)) unlinkSync(`${MEDIA}/${op.src.slice(7)}`); return null; }
  }
  return 'That button isn’t hooked up.';
}
