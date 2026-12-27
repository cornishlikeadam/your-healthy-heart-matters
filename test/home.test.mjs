import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
Object.assign(process.env, { PORT: '18043', HOST: '127.0.0.1', DATA_DIR: mkdtempSync(tmpdir() + '/home-'), ADMIN_PASSWORD: 'test-only', PUBLIC_SITE: '0', AI_LIVE: '0' });
const { server } = await import('../server.js'), { VIDEOS } = await import('../zone.js'), { ties } = await import('../connect.js'), { SHEETS } = await import('../take.js'), { ROOMS } = await import('../house.js'), { OWN } = await import('../content.js'), { LIB } = await import('../kb.js'), { TOPICS, MOODS } = await import('../together.js');
const B = 'http://127.0.0.1:18043', get = async p => (await fetch(B + p)).text(), post = (p, body, h = {}) => fetch(B + p, { method: 'POST', redirect: 'manual', headers: { origin: B, ...h }, body: new URLSearchParams(body) }), room = async f => { const r = await post('/watch/room', f); return { status: r.status, ...(await r.json()) }; };
test.after(() => { server.closeAllConnections(); server.close(); });
// Listens to a room's line until something matches
const listen = async key => { const r = await fetch(B + '/watch/room?key=' + key), rd = r.body.getReader(), d = new TextDecoder(); let all = ''; return { status: r.status, until: async re => { while (!re.test(all)) { const { value, done } = await rd.read(); if (done) break; all += d.decode(value); } assert.match(all, re); return all; }, end: () => rd.cancel() }; };

test('every video leads somewhere: a library topic, a talk topic and what to watch next', () => {
  const ids = new Set(VIDEOS.map(v => v.id)), lib = new Set(LIB.map(l => l.id)), t = ties(VIDEOS); assert.equal(ids.size, VIDEOS.length);
  for (const v of VIDEOS) { const x = t[v.id]; assert.ok(lib.has(x.lib), v.id); assert.ok(TOPICS.includes(x.talk), v.id); assert.ok(x.next.length && x.next.every(n => ids.has(n) && n !== v.id), v.id); assert.ok(x.ask && x.line, v.id); }
});
test('every room in the house opens onto a page that exists', async () => { const h = await get('/'); for (const [id] of ROOMS) { assert.ok(h.includes(`data-room="${id}"`), id); assert.ok(h.includes(`data-go="${id}"`), id); } for (const [, to] of h.matchAll(/href="([^"]+)" data-go=/g)) assert.equal((await fetch(B + to)).status, 200, to); });
test('six sheets to take home, each with a blank PDF, and an unknown one falls back to the fridge', async () => {
  for (const s of SHEETS) { const h = await get('/take?sheet=' + s.id); assert.match(h, new RegExp(`<article class="sheet" id="${s.id}">`)); const r = await fetch(`${B}/take/${s.id}.pdf`); assert.equal(r.status, 200, s.id); assert.equal(r.headers.get('content-type'), 'application/pdf'); assert.equal((await r.text()).slice(0, 5), '%PDF-'); }
  assert.match(await get('/take?sheet=%3Cscript%3E'), /<article class="sheet" id="fridge">/); assert.match(await get('/take'), /Call 911 for any of these/);
});
test('the check-in counts each person once, and only from this site', async () => {
  const a = await post('/today', { mood: 'proud', js: '1' }), me = { cookie: a.headers.get('set-cookie').split(';')[0] }; assert.equal((await a.json()).n.proud, 1);
  assert.equal((await (await post('/today', { mood: 'proud', js: '1' }, me)).json()).n.proud, 1); const c = await (await post('/today', { mood: 'tired', js: '1' }, me)).json(); assert.equal(c.n.tired, 1); assert.ok(!c.n.proud);
  assert.equal((await post('/today', { mood: 'nope' })).headers.get('location'), '/'); assert.equal((await post('/today', { mood: 'proud' }, { origin: 'https://evil.example' })).status, 403); assert.equal(MOODS.length, 4);
});
test('two people can share a room, and nothing they say is saved', async () => {
  const [v, w] = VIDEOS.map(x => x.id), rose = await room({ do: 'open', name: 'Rose', data: JSON.stringify([v, 'bad id']) }); assert.match(rose.code, /^\w{6}$/); const a = await listen(rose.key); await a.until(/event: hello/);
  const sam = await room({ do: 'join', name: 'Sam', code: rose.code.toLowerCase() }), b = await listen(sam.key); const hi = await b.until(/event: hello/); assert.ok(hi.includes(v) && !hi.includes('bad id'));
  await room({ do: 'say', key: sam.key, data: 'my chest hurts <b>' }); await a.until(/event: say\ndata: .*my chest hurts <b>.*"alarm":true/); await room({ do: 'pad', key: rose.key, data: JSON.stringify([w]) }); await b.until(new RegExp(`event: pad\\ndata: .*${w}`));
  await room({ do: 'leave', key: sam.key }); await a.until(/"left":"Sam"/); assert.equal((await room({ do: 'say', key: sam.key, data: 'x' })).status, 410); a.end(); b.end();
  for (const p of readdirSync(process.env.DATA_DIR).filter(f => f !== 'media')) assert.ok(!readFileSync(process.env.DATA_DIR + '/' + p).includes('my chest hurts'), p);
});
test('rooms hold six, need a name, and refuse a wrong code', async () => {
  assert.equal((await room({ do: 'open', name: '' })).status, 400); assert.equal((await room({ do: 'join', name: 'X', code: 'ZZZZZZ' })).status, 404); const r = await room({ do: 'open', name: 'One' }); for (let i = 2; i < 7; i++) assert.ok((await room({ do: 'join', name: 'P' + i, code: r.code })).key);
  assert.match((await room({ do: 'join', name: 'P7', code: r.code })).error, /full/); assert.equal((await listen('nobody')).status, 410);
});
test('her own words are word for word from her first site', () => { const old = readdirSync('docs/recovered-heart-site', { recursive: true }).map(f => 'docs/recovered-heart-site/' + f).filter(f => /\.(html|md|txt)$/.test(f) && existsSync(f)).map(f => readFileSync(f, 'utf8')).join('\n').replace(/&#8217;|&rsquo;|'/g, '’').replace(/&#8230;|&hellip;|\.\.\./g, '…').replace(/<[^>]+>/g, '').replace(/\s+/g, ' '); for (const q of OWN) assert.ok(old.includes(q), q); });
test('everyone in a room, the sender too, gets each change to the pad in the same order', async () => {
  const [v, w, x] = VIDEOS.map(q => q.id), r = await room({ do: 'open', name: 'Rose', data: JSON.stringify([v]) }), a = await listen(r.key), s = await room({ do: 'join', name: 'Sam', code: r.code }), b = await listen(s.key); await a.until(/event: hello/); await b.until(/event: hello/);
  await Promise.all([room({ do: 'pad', key: r.key, data: JSON.stringify([v, w]) }), room({ do: 'pad', key: s.key, data: JSON.stringify([v, x]) })]); const lists = t => [...t.matchAll(/event: pad\ndata: (.*)/g)].map(m => m[1]).join(), two = /event: pad[^]*event: pad\ndata: .*\n/; assert.equal(lists(await a.until(two)), lists(await b.until(two))); a.end(); b.end();
});
test('a person who stops reading is cut off, and the site stays up', async () => {
  const { listen: line } = await import('../rooms.js'), { EventEmitter } = await import('node:events'), r = await room({ do: 'open', name: 'Slow' });
  const res = Object.assign(new EventEmitter(), { writableLength: 0, writableEnded: false, destroyed: false, n: 0, writeHead() {}, write() { if (this.writableEnded) throw new Error('write after end'); this.n++; }, end() { this.writableEnded = true; }, destroy() { this.destroyed = true; this.emit('close'); } });
  assert.ok(line(r.key, res, {})); res.emit('error', new Error('gone')); const n = res.n; res.writableLength = 70000; await room({ do: 'heart', key: r.key }); assert.ok(res.destroyed); assert.equal(res.n, n);
});
test('nothing links to the archived page with her old prices', async () => { for (const p of ['/', '/veola', '/ask', '/services']) assert.doesNotMatch(await get(p), /web\.archive\.org[^"]*yourhealthyheartmatters/, p); });
