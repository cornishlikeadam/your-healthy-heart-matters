import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
Object.assign(process.env, { PORT: '8031', DATA_DIR: mkdtempSync(tmpdir() + '/heart-'), ADMIN_PASSWORD: 'smoke-test' });
const { server } = await import('../server.js'), { SCENES, VIDEOS } = await import('../zone.js');
const B = 'http://localhost:8031', get = async (p, h) => (await fetch(B + p, { headers: h })).text(), post = (path, body, h = {}) => fetch(B + path, { method: 'POST', redirect: 'manual', headers: { origin: B, ...h }, body: new URLSearchParams(body) });
const login = async () => ({ cookie: (await post('/admin/login', { password: 'smoke-test' })).headers.get('set-cookie').split(';')[0] });
test.after(() => server.close());
test('every page answers and links only to pages that exist', async () => { const seen = new Set(['/', '/admin']); for (const p of seen) { const r = await fetch(B + p); assert.equal(r.status, 200, p); const h = await r.text(); assert.doesNotMatch(h, /undefined|\[object|mary\s*kay|empowered conference/i, p); for (const [, l] of h.matchAll(/href="(\/[a-z-]*)(?:#[\w-]*)?"/g)) seen.add(l); } assert.ok(seen.size >= 9); });
test('every emergency has steps, a source and at least four videos', () => { const ids = new Set(VIDEOS.map(v => v.id)); for (const s of SCENES) { assert.ok(s.vids.length >= 4 && s.vids.every(v => ids.has(v)), s.id); assert.match(s.steps.join(' '), /911/); assert.match(s.src[1], /^https:/); } });
test('posts wait for approval and other sites cannot post', async () => { assert.equal((await post('/heart-to-heart', { name: 'a', body: 'hidden words' })).status, 303); assert.doesNotMatch(await get('/heart-to-heart'), /hidden words/); assert.equal((await post('/heart-to-heart', { name: 'a', body: 'b' }, { origin: 'https://evil.com' })).status, 403); });
test('a call request reaches her inbox', async () => { assert.match((await post('/call', { name: 'Ann', contact: '3145550100', pick: 'Cholesterol' })).headers.get('location'), /coaching\?sent=ok/); assert.match(await get('/admin', await login()), /Ann[\s\S]*Cholesterol/); });
test('only YouTube links go in the zone, and titles are made safe', async () => { const h = await login(); await post('/admin/video', { title: 'Bad', url: 'https://evil.com/watch?v=SMsTLXiyQWc' }, h); await post('/admin/video', { title: '<b>Mine', url: 'https://youtu.be/abcdefghijk', topic: 'CPR' }, h); const z = await get('/emergency'); assert.match(z, /&lt;b&gt;Mine/); assert.doesNotMatch(z, /evil\.com|<b><b>Mine/); });
test('the meeting link stays hidden until the doors open', async () => { const h = await login(); await post('/admin/room', { title: 'T', link: 'https://zoom.us/j/1' }, h); const code = /meet\?code=(\w{6})/.exec(await get('/admin', h))[1]; assert.doesNotMatch(await (await post('/meet', { code, name: 'A' })).text(), /zoom\.us/); await post('/admin/room/open', { id: '1' }, h); assert.match(await (await post('/meet', { code, name: 'A' })).text(), /zoom\.us/); });

const ask = async (q, h) => (await post('/ask', { q }, h)).json(), dos = r => r.cards.map(c => c.do);
test('every library topic links to real topics, has a source and a question', async () => { const { LIB } = await import('../kb.js'), ids = new Set(LIB.map(l => l.id)); assert.equal(ids.size, LIB.length); for (const l of LIB) { assert.ok(l.near.length && l.near.every(n => ids.has(n)), l.id); assert.match(l.src[1], /^https:/, l.id); assert.ok(l.ask && l.t.length, l.id); } });
test('the helper sends emergencies to 911 and medicine changes to a professional', async () => {
  for (const q of ['my chest hurts and my arm is numb', 'my husband’s face is drooping', 'he collapsed', 'I can’t breathe', '195 over 110']) { const r = await ask(q); assert.ok(r.alarm, q); assert.ok(r.cards.some(c => c.to === 'tel:911'), q); }
  assert.match((await ask('my chest hurts and my arm is numb')).cards.map(c => c.to).join(), /chest/);
  assert.match((await ask('should I stop taking my lisinopril')).say.join(' '), /doctor|pharmacist/i);
});
test('the helper never makes up a price, and says so when it does not know', async () => { assert.doesNotMatch(JSON.stringify(await ask('how much does it cost')), /\$\d/); assert.ok((await ask('who won the world series')).missed); });
test('questions lead to actions', async () => { assert.ok(dos(await ask('my pressure is 142 over 91')).includes('bp')); assert.ok(dos(await ask('get me ready for my doctor')).includes('visit')); assert.ok(dos(await ask('I want to book a call')).includes('call')); });
test('members only: sending readings needs a membership, and pausing one closes it', async () => {
  assert.equal((await post('/members/send', { body: '120/80' })).status, 403); assert.equal((await post('/members/in', { code: 'NOPE' })).status, 404);
  const desk = await login(); await post('/admin/member', { name: 'Rose' }, desk); const code = /Rose[\s\S]*?codeshow">(\w+)</.exec(await get('/admin', desk))[1], h = { cookie: (await post('/members/in', { code })).headers.get('set-cookie').split(';')[0] };
  assert.match(await get('/members', h), /Welcome, Rose/); await post('/members/send', { body: '142/91 today' }, h); assert.match(await get('/admin', desk), /Readings from a member[\s\S]*142\/91 today/);
  await post('/admin/member/active', { id: '1' }, desk); assert.doesNotMatch(await get('/members', h), /Welcome, Rose/);
});
test('the helper talks to no outside company unless it is switched on', async () => { const { ON } = await import('../ai.js'); assert.equal(ON, false); assert.equal((await ask('what is afib')).ai, undefined); });
