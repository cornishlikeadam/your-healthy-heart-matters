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
test('every moving phrase is still on its page, and emergency steps never move', async () => { const { MOVES } = await import('../motion.js'); for (const [path, list] of Object.entries(MOVES)) { const h = await get(path), n = h.match(/class="kx /g)?.length; if (!['/members', '/events'].includes(path)) assert.equal(n, list.length, path + ' has ' + n + ' of ' + list.length); } assert.doesNotMatch(await get('/emergency'), /class="kx /); });
test('Pause is remembered on the next page', async () => { assert.doesNotMatch(await get('/'), /<html[^>]*still/); assert.match(await get('/coaching', { cookie: 'still=1' }), /<html[^>]*class="still"/); });
const day = n => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
test('events: added at the desk, on the site, in a calendar at the right hour, and guests reach the inbox', async () => {
  const h = await login(); assert.match(await get('/events'), /Nothing is on the calendar yet/);
  assert.match((await post('/admin/event', { title: 'Bad', day: '2027-02-31', start: '10:00' }, h)).headers.get('location'), /badevent/); assert.match((await post('/admin/event', { title: 'Bad', day: day(3), start: '10:00', link: 'javascript:alert(1)' }, h)).headers.get('location'), /badevent/);
  await post('/admin/event', { title: 'Pressure <b>check', kind: 'In person', day: '2099-07-04', start: '10:00', place: 'Hall; A' }, h); await post('/admin/event', { title: 'Winter talk', day: '2099-01-10', start: '18:30', finish: '20:00' }, h); await post('/admin/event', { title: 'Old one', day: '2020-01-10', start: '18:30' }, h);
  const p = await get('/events'); assert.match(p, /Pressure &lt;b&gt;check/); assert.match(p, /Already happened[\s\S]*Old one/); assert.match(await get('/'), /Winter talk/);
  const a = await get('/events/1.ics'), b = await get('/events/2.ics'); assert.match(a, /DTSTART:20990704T150000Z\r\n/); assert.match(a, /LOCATION:Hall\\; A/); assert.match(b, /DTSTART:20990111T003000Z[\s\S]*DTEND:20990111T020000Z/);
  await post('/events/coming', { id: '1', name: 'Joe', contact: '3145550101', many: '3' }); assert.match(await get('/admin', h), /Joe[\s\S]*Coming to an event[\s\S]*People: 3/); assert.equal((await fetch(B + '/events/99.ics')).status, 404);
});
test('community: only the writer sees a waiting post, answers show after approval, and tapping twice counts once', async () => {
  const h = await login(), r = await post('/heart-to-heart', { name: 'Dee', title: 'Does salt sneak up on you?', body: 'Mine did', topic: 'Food' }), mine = { cookie: r.headers.get('set-cookie').split(';')[0] }; assert.match(r.headers.get('set-cookie'), /HttpOnly/);
  const id = /data-mine="(\d+)"/.exec(await get('/heart-to-heart', mine))[1]; assert.match(await get('/heart-to-heart/' + id, mine), /Only you can see this/); assert.equal((await fetch(B + '/heart-to-heart/' + id)).status, 404); assert.doesNotMatch(await get('/heart-to-heart'), /salt sneak/);
  await post('/admin/post/live', { id }, h); assert.match(await get('/heart-to-heart?topic=Food'), /salt sneak/); assert.doesNotMatch(await get('/heart-to-heart?topic=Medicine'), /salt sneak/); assert.match(await get('/heart-to-heart?show=waiting'), /salt sneak/); assert.match(await get('/heart-to-heart?q=SNEAK'), /salt sneak/);
  await post('/heart-to-heart', { name: 'Al', body: 'Read the label', parent: id }); assert.doesNotMatch(await get('/heart-to-heart/' + id), /Read the label/);
  await post('/admin/post/reply', { id, body: 'Good question' }, h); assert.match(await get('/heart-to-heart/' + id), /1 answer</); assert.doesNotMatch(await get('/heart-to-heart?show=waiting'), /salt sneak/);
  await post('/heart-to-heart/same', { id }, mine); assert.match(await get('/heart-to-heart/' + id, mine), /I feel the same \(1\)/); await post('/heart-to-heart/same', { id }, mine); assert.doesNotMatch(await get('/heart-to-heart/' + id, mine), /the same \(/);
  await post('/heart-to-heart/flag', { id }); assert.match(await get('/admin', h), /A post to look at/);
});
test('a post that sounds like an emergency points to 911, and Veola’s question becomes a conversation', async () => {
  const h = await login(), r = await post('/heart-to-heart', { name: 'X', title: 'Help', body: 'my chest hurts and my arm is numb' }); assert.match(r.headers.get('location'), /sent=alarm/); assert.match(await get('/heart-to-heart?sent=alarm'), /call 911/); assert.match(await get('/admin', h), /reads like an emergency/);
  await post('/admin/question', { question: 'What time do you take your pressure?' }, h); assert.match(await get('/'), /Veola asks[\s\S]*What time do you take/); assert.match(await get('/heart-to-heart'), /Be the first to answer/); await post('/admin/question', { question: '' }, h); assert.doesNotMatch(await get('/'), /Veola asks/);
});
