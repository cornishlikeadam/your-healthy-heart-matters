import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
Object.assign(process.env, { PUBLIC_SITE: '1', AI_LIVE: '0', PORT: '18047', HOST: '127.0.0.1', DATA_DIR: mkdtempSync(tmpdir() + '/editor-heart-'), ADMIN_PASSWORD: 'trial-only-words' });
const { server } = await import('../server.js'), E = await import('../edits.js'), V = await import('../pages.js'), D = await import('../db.js');
test.after(() => server.close());
const O = 'http://127.0.0.1:18047'; let cookie = '';
const get = (p, c = cookie) => fetch(O + p, { headers: c ? { cookie: c } : {}, redirect: 'manual' }), text = async (p, c = '') => (await get(p, c)).text();
const post = (p, o) => fetch(O + p, { method: 'POST', redirect: 'manual', headers: { origin: O, cookie }, body: new URLSearchParams(o) });
const op = async o => { const r = await fetch(O + '/admin/site', { method: 'POST', headers: { origin: O, cookie, 'content-type': 'application/json' }, body: JSON.stringify(o) }); return { status: r.status, ...await r.json() }; };
const ok = async o => { const r = await op(o); assert.equal(r.error, undefined, JSON.stringify(o)); return r; };
const spot = async (page, words) => { const h = await text(page + '?edit', cookie), s = [...h.matchAll(/data-w="([^"]+)" data-kind="(\w+)"([^>]*)>([^<]*)/g)].find(m => m[4].includes(words)); assert.ok(s, words); return { key: s[1], kind: s[2] }; };

test('only the owner can edit: strangers get no marks, no list and no saves', async () => {
  assert.doesNotMatch(await text('/?edit'), /data-w=/); assert.equal((await get('/admin/site.json', '')).status, 401); assert.equal((await get('/admin/edit', '')).status, 303); assert.equal((await op({ do: 'live' })).status, 401);
  const r = await post('/admin/login', { password: 'trial-only-words' }); cookie = r.headers.get('set-cookie').split(';')[0]; assert.equal((await get('/admin/edit')).status, 200);
  assert.equal((await fetch(O + '/admin/site', { method: 'POST', headers: { origin: 'https://evil.example', cookie }, body: '{}' })).status, 403);
  assert.match((await get('/?edit')).headers.get('content-security-policy'), /frame-ancestors 'self'/); assert.match((await get('/')).headers.get('content-security-policy'), /frame-ancestors 'none'/);
});
test('with no changes, every page is exactly what it was, and edit marks leave the words alone', async () => {
  const strip = h => h.replace(/<script type="application\/json" id="parts">[\s\S]*?<\/script>/, '').replace(/<[^>]+>/g, '');
  for (const p of V.PATHS) { const main = h => /<main id="main">([\s\S]*)<\/main>/.exec(h)[1], live = main(await text(p)), edit = main(await text(p + '?edit', cookie)); assert.doesNotMatch(live, /data-w=|data-s=|<!--x-->/); assert.ok((edit.match(/data-w=/g) || []).length > 5, p); const a = strip(edit).replace(/\s+/g, ''), b = strip(live).replace(/\s+/g, ''); assert.equal(a, b, p); const keys = [...edit.matchAll(/data-w="([^"]+)"/g)].map(m => m[1]); assert.equal(new Set(keys).size, keys.length, p); }
});
test('words: saved as a draft first, live on request, unsafe code stripped, and undone', async () => {
  const s = await spot('/', 'High blood pressure and high cholesterol usually');
  await ok({ do: 'words', path: '/', ...s, h: 'Brand <b>new</b> words <script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">bad</a> <a href="/coaching">good</a>' });
  assert.doesNotMatch(await text('/'), /Brand/); assert.match(await text('/?edit', cookie), /Brand <b>new<\/b>/);
  await ok({ do: 'live' }); const h = await text('/'); assert.match(h, /Brand <b>new<\/b> words {1,2}bad <a href="\/coaching">good<\/a>/); assert.doesNotMatch(h, /alert\(1\)|onerror|javascript:/);
  await ok({ do: 'undo' }); assert.doesNotMatch(await text('/?edit', cookie), /Brand/); assert.match(await text('/'), /Brand/); await ok({ do: 'live' }); assert.doesNotMatch(await text('/'), /Brand/);
});
test('clearing a list line takes its bullet with it; headlines and links can change; 911 cannot', async () => {
  const s = await spot('/numbers', 'five minutes'); const before = (/<ol>([\s\S]*?)<\/ol>/.exec(await text('/numbers'))[1].match(/<li/g)).length;
  await ok({ do: 'words', path: '/numbers', ...s, h: '' }); await ok({ do: 'live' }); assert.equal((/<ol>([\s\S]*?)<\/ol>/.exec(await text('/numbers'))[1].match(/<li/g)).length, before - 1);
  const edit = await text('/coaching?edit', cookie), poster = /data-w="([^"]+)" data-kind="poster"/.exec(edit)[1]; await ok({ do: 'words', path: '/coaching', key: poster, kind: 'poster', h: 'Hello <there>\nfriend' }); await ok({ do: 'live' }); const h = await text('/coaching'); assert.match(h, /&lt;there/); assert.doesNotMatch(h, /<there>/);
  const z = await text('/emergency?edit', cookie), nine = /<a[^>]*href="tel:911"[^>]*>/.exec(z)[0]; assert.match(nine, /data-locked/); const key = /data-w="([^"]+)"/.exec(nine)[1]; await op({ do: 'words', path: '/emergency', key, h: 'gone' }); assert.match(await text('/emergency?edit', cookie), /href="tel:911"[^>]*>Call 911/); await ok({ do: 'undo' });
});
test('parts: hide, move, add, change and delete, but the emergency steps stay', async () => {
  const parts = async p => JSON.parse(/id="parts">([\s\S]*?)<\/script>/.exec(await text(p + '?edit', cookie))[1]).parts;
  assert.match((await op({ do: 'hide', path: '/emergency', key: 'zone' })).error, /stays/);
  const first = await parts('/coaching'), keys = first.map(p => p.key); await ok({ do: 'hide', path: '/coaching', key: keys[1] });
  const r = await ok({ do: 'block', path: '/coaching', block: { kind: 'quote', html: 'She called me back.', who: 'A <b>name</b>' }, keys: ['new', ...keys] }); await ok({ do: 'live' });
  const h = await text('/coaching'), main = h.slice(h.indexOf('<main')); assert.ok(main.indexOf('She called me back.') < main.indexOf('class="lead"')); assert.match(main, /A &lt;b&gt;name/); assert.doesNotMatch(main, /<section class="does"/); // hidden means the words are gone from the page too
  assert.match((await op({ do: 'block', path: '/coaching', block: { kind: 'video', yt: 'https://evil.example/x' } })).error, /YouTube/); assert.match((await op({ do: 'block', path: '/coaching', block: { kind: 'button', label: 'x', to: 'javascript:1' } })).error, /link/);
  await ok({ do: 'unblock', path: '/coaching', key: r.id }); await ok({ do: 'hide', path: '/coaching', key: keys[1] }); await ok({ do: 'live' }); assert.doesNotMatch(await text('/coaching'), /She called me back|class="does" hidden/);
});
test('pages: make one, rename it in the menu, turn one off, delete one', async () => {
  const r = await ok({ do: 'page', name: 'Sunday Dinners & More' }); assert.equal(r.id, '/sunday-dinners-more'); assert.equal((await get(r.id, '')).status, 404); await ok({ do: 'live' });
  const h = await text(r.id); assert.match(h, /<h1 class="poster/); assert.match(h, /href="\/sunday-dinners-more"[^>]*>Sunday Dinners &amp; More/); assert.match(await text('/sitemap.xml'), /sunday-dinners/);
  for (const name of ['Admin', 'Coaching', 'x']) assert.ok((await op({ do: 'page', name })).error, name);
  const m = (await (await get('/admin/site.json')).json()).menu; m.find(x => x.h === r.id).t = '<i>Dinner</i>'; await ok({ do: 'menu', menu: m }); await ok({ do: 'shut', path: '/meet' }); assert.ok((await op({ do: 'shut', path: '/emergency' })).error); await ok({ do: 'live' });
  const home = await text('/'); assert.match(home, /&lt;i&gt;Dinner/); assert.doesNotMatch(/<nav id="nav"[\s\S]*?<\/nav>/.exec(home)[0], /href="\/meet"/); assert.equal((await get('/meet', '')).status, 404); assert.equal((await get('/meet?edit')).status, 200);
  await ok({ do: 'unpage', path: r.id }); await ok({ do: 'shut', path: '/meet' }); await ok({ do: 'live' }); assert.equal((await get(r.id, '')).status, 404); assert.equal((await get('/meet', '')).status, 200);
});
test('look: every ready-made set is readable, unreadable colors are refused, fonts exist', async () => {
  for (const [k, s] of Object.entries(E.SETS)) assert.deepEqual(E.hard({ colors: Object.fromEntries(Object.keys(E.NOW).map(c => [c, s[c]])) }), [], k);
  assert.match((await op({ do: 'look', colors: { deep: '#ffff00' } })).error, /read/); await ok({ do: 'look', head: 'fraunces', body: 'atkinson', size: '1.12', shape: 'round', colors: { ...E.SETS.garden } }); await ok({ do: 'live' });
  const h = await text('/'); assert.match(h, /--teal:#17402f/); for (const u of h.matchAll(/url\((\/fonts\/[^)]+)\)/g)) assert.equal((await get(u[1], '')).status, 200, u[1]); await ok({ do: 'look', head: 'anybody', body: 'anek', size: '1', shape: 'leaf', colors: {} }); await ok({ do: 'live' }); assert.doesNotMatch(await text('/'), /--teal:#17402f/);
});
test('pictures: real ones are kept, disguised files are refused, used ones cannot be deleted', async () => {
  const up = b => fetch(O + '/admin/picture', { method: 'POST', headers: { origin: O, cookie }, body: b }).then(r => r.json()); assert.ok((await up(Buffer.from('<svg onload=alert(1)>aaaaaaaaaaaaaaaaaaaa'))).error);
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'), { src } = await up(png); assert.match(src, /^\/media\/[0-9a-f]{20}\.png$/); assert.equal((await get(src, '')).headers.get('content-type'), 'image/png');
  const key = /data-w="([^"]+)" data-kind="pic"/.exec((await text('/veola?edit', cookie)).split('<main')[1])[1]; await ok({ do: 'pic', path: '/veola', key, src, alt: 'A "test"', w: 1, h: 1 }); assert.ok((await op({ do: 'unpicture', src })).error); await ok({ do: 'pic', path: '/veola', key, back: true }); await ok({ do: 'unpicture', src }); assert.equal((await get(src, '')).status, 404); assert.ok((await op({ do: 'pic', path: '/veola', key, src: '/media/../site.db' })).error);
});
test('go back: an older live version returns, and odd names cannot poison the store', async () => {
  const v = (await (await get('/admin/site.json')).json()).versions; await ok({ do: 'version', id: v.at(-1).id }); await op({ do: 'words', path: '__proto__', key: 'aaaaaaaaaa', h: 'x' }); assert.equal({}.aaaaaaaaaa, undefined); assert.equal((await op({ do: 'constructor' })).status, 400);
});
test('the desk: lists can be changed, built-in videos hidden, and the password replaced', async () => {
  await post('/admin/event', { title: 'Walk', kind: 'x', day: '2027-02-05', start: '10:00' }); const id = D.one('SELECT id FROM event').id; await post('/admin/event', { id, title: 'Long walk', day: '2027-02-06', start: '11:00' }); assert.equal(D.all('SELECT * FROM event').length, 1); assert.match(await text('/events'), /Long walk/);
  const vid = /data-v="([\w-]{11})"/.exec(await text('/watch'))[1]; await post('/admin/video/hide', { id: vid }); assert.ok(!(await text('/watch')).includes(`data-v="${vid}"`)); await post('/admin/video/hide', { id: vid }); assert.ok((await text('/watch')).includes(`data-v="${vid}"`));
  D.run("INSERT INTO post(topic,name,body,live) VALUES('x','Guest','mine',1)"); const g = D.one("SELECT id FROM post WHERE name='Guest'").id; await post('/admin/post/words', { id: g, body: 'changed' }); assert.equal(D.one('SELECT body FROM post WHERE id=?', g).body, 'mine');
  await post('/admin/password', { old: 'wrong', password: 'four calm words here', again: 'four calm words here' }); assert.ok(D.checkPassword('trial-only-words')); const old = cookie, r = await post('/admin/password', { old: 'trial-only-words', password: 'four calm words here', again: 'four calm words here' }); cookie = r.headers.get('set-cookie').split(';')[0]; assert.ok(D.checkPassword('four calm words here')); assert.equal((await get('/admin/edit', old)).status, 303); assert.equal((await get('/admin/edit')).status, 200);
});
test('the password a host sets steps aside for hers, across restarts, until the host sets a new one', () => {
  const DATA_DIR = mkdtempSync(tmpdir() + '/restart-heart-'), db = JSON.stringify(new URL('../db.js', import.meta.url).href);
  const boot = (ADMIN_PASSWORD, code) => { const r = spawnSync(process.execPath, ['--input-type=module', '-e', `const D = await import(${db}); const ok = D.checkPassword; console.log(JSON.stringify(${code}))`], { env: { ...process.env, DATA_DIR, ADMIN_PASSWORD }, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout); };
  assert.equal(boot('host words one', "ok('host words one')"), true); assert.equal(boot('host words one', "(D.setPassword('her own four words'), ok('her own four words'))"), true);
  for (let i = 0; i < 2; i++) assert.deepEqual(boot('host words one', "[ok('her own four words'), ok('host words one')]"), [true, false]); assert.deepEqual(boot('', "[ok('her own four words'), ok('')]"), [true, false]);
  const seat = boot('host words one', 'D.newSession()'); assert.equal(boot('host words one', `D.validSession('${seat}')`), true); // a restart alone signs nobody out
  assert.deepEqual(boot('host words two', `[ok('host words two'), ok('her own four words'), D.validSession('${seat}')]`), [true, false, false]); boot('host words two', "(D.setPassword('her next four words'), 1)"); assert.equal(boot('host words two', "ok('her next four words')"), true);
});
test('a stranger’s slow post is never drawn from her draft, however many pages she opens meanwhile', async () => {
  const s = await spot('/members', 'Members get a helper'); await ok({ do: 'words', path: '/members', ...s, h: 'Only in the draft' });
  const body = 'code=ZZZZZZ', slow = () => new Promise((yes, no) => { const r = http.request(O + '/members/in', { method: 'POST', headers: { origin: O, 'content-type': 'application/x-www-form-urlencoded', 'content-length': body.length } }, async res => { let h = ''; for await (const c of res) h += c; yes({ h, status: res.statusCode, frame: res.headers['content-security-policy'] }); }); r.on('error', no); r.write(body.slice(0, 5)); setTimeout(() => r.end(body.slice(5)), 150); });
  const all = [slow(), slow(), slow()]; for (let i = 0; i < 6; i++) { assert.match(await text('/members?edit', cookie), /Only in the draft/); await new Promise(r => setTimeout(r, 15)); }
  for (const r of await Promise.all(all)) { assert.equal(r.status, 404); assert.match(r.h, /Members get a helper/); assert.doesNotMatch(r.h, /Only in the draft|data-w=|edit-view/); assert.match(r.frame, /frame-ancestors 'none'/); } await ok({ do: 'undo' });
});
test('headline words stay plain words in every other kind of spot', async () => {
  const bad = '<img src=x onerror=boom()>', h = await text('/?edit', cookie), all = [...h.slice(h.indexOf('<main')).matchAll(/data-w="([^"]+)" data-kind="(words|loose|poster)"(?! data-locked)/g)], of = k => all.find(m => m[2] === k)?.[1]; let n = 0;
  for (const k of ['words', 'loose', 'poster']) if (of(k)) { n++; await ok({ do: 'words', path: '/', key: of(k), kind: 'poster', h: bad }); } assert.ok(n > 1); await ok({ do: 'live' });
  for (const p of [await text('/'), await text('/?edit', cookie)]) { assert.doesNotMatch(p, /<img src=x/); assert.match(p, /&lt;img src=x/); } await ok({ do: 'reset', path: '/' }); await ok({ do: 'live' });
});
test('any part can be hidden: its words leave the page, and no script is sent that needs it', async () => {
  for (const path of V.PATHS) {
    const parts = JSON.parse(/id="parts">([\s\S]*?)<\/script>/.exec(await text(path + '?edit', cookie))[1]).parts, keys = parts.flatMap(p => [...(p.fixed ? [] : [p.key]), ...(p.inside || []).map(i => i.key)]), before = (await text(path)).match(/<section/g).length; if (!keys.length) continue;
    for (const key of keys) await ok({ do: 'hide', path, key }); await ok({ do: 'live' }); const h = await text(path), main = /<main id="main">([\s\S]*)<\/main>/.exec(h)[1]; assert.doesNotMatch(main, /<section(?! id="sheet" hidden)|data-off/, path); assert.equal(h.match(/<h1/g).length, 1, path); assert.ok(before > 0); assert.equal((await get(path, '')).status, 200); assert.doesNotMatch(h, /library\.js|\/take\.js/); await ok({ do: 'reset', path });
  }
  await ok({ do: 'live' }); D.run("INSERT INTO member(code,name) VALUES('TRAYXX','Tray')"); const id = D.one("SELECT id FROM member WHERE code='TRAYXX'").id, me = `yhm=${D.newPass(id)}`, inside = JSON.parse(/id="parts">([\s\S]*?)<\/script>/.exec(await text('/members?edit&in', cookie))[1]).parts.map(p => p.key); assert.deepEqual(inside, ['mhead', 'ab', 'jobs']); assert.match(await text('/members', me), /<section id="sheet" hidden>/); D.run('DELETE FROM member WHERE id=?', id);
  assert.match(await text('/library'), /library\.js/); assert.match(await text('/take'), /\/take\.js/);
});
test('hiding the part with the page’s main headline hands that job to her first headline', async () => {
  const r = await ok({ do: 'block', path: '/coaching', block: { kind: 'words', head: 'My own start', html: 'Hi.' } }); await ok({ do: 'live' }); assert.equal((await text('/coaching')).match(/<h1/g).length, 1);
  await ok({ do: 'hide', path: '/coaching', key: 'lead' }); await ok({ do: 'live' }); const h = await text('/coaching'); assert.equal(h.match(/<h1/g).length, 1); assert.match(h, /<section class="made[^>]*><div><h1/); await ok({ do: 'hide', path: '/coaching', key: 'lead' }); await ok({ do: 'unblock', path: '/coaching', key: r.id }); await ok({ do: 'live' });
});
test('a page may take a name the first site used, and its old address follows', async () => {
  for (const [name, to] of [['Services', '/services'], ['FAQs', '/faqs'], ['About us', '/about-us'], ['Contact us', '/contact-us']]) {
    const was = await get(to, ''); assert.equal(was.status, 301); assert.equal(was.headers.get('cache-control'), 'no-store'); assert.equal((await ok({ do: 'page', name })).id, to); assert.equal((await get(to + '?edit')).status, 200); assert.equal((await get(to, '')).status, 301, 'not before it is live');
    await ok({ do: 'live' }); assert.equal((await get(to, '')).status, 200); assert.match(await text(to), /<h1 class="poster/); assert.equal((await get(to + '/', '')).headers.get('location'), to);
    await ok({ do: 'unpage', path: to }); await ok({ do: 'live' }); const back = await get(to + '/', ''); assert.equal(back.status, 301); assert.notEqual(back.headers.get('location'), to);
  }
});
test('an older version whose picture was deleted comes back without it, with the rest in place', async () => {
  const b = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.from('a second small picture')]), { src } = await (await fetch(O + '/admin/picture', { method: 'POST', headers: { origin: O, cookie }, body: b })).json(), key = /data-w="([^"]+)" data-kind="pic"/.exec((await text('/veola?edit', cookie)).split('<main')[1])[1];
  await ok({ do: 'pic', path: '/veola', key, src, alt: 'x' }); const r = await ok({ do: 'block', path: '/veola', block: { kind: 'words', head: 'Kept words', html: 'Still here.', src, alt: 'x' } }); await ok({ do: 'live', note: 'with picture' }); assert.ok((await text('/veola')).split(src).length > 2);
  await ok({ do: 'pic', path: '/veola', key, back: true }); await ok({ do: 'unblock', path: '/veola', key: r.id }); await ok({ do: 'live' }); await ok({ do: 'unpicture', src });
  const v = (await (await get('/admin/site.json')).json()).versions.find(v => v.note === 'with picture'); await ok({ do: 'version', id: v.id }); await ok({ do: 'live' }); const h = await text('/veola'); assert.ok(!h.includes(src)); assert.match(h, /Still here\./); assert.match(h, /src="\/img\/veola-cut\.webp"/); assert.ok(!JSON.stringify(E.site(false)).includes(src)); assert.deepEqual(E.site(false).pics, {});
  await ok({ do: 'unblock', path: '/veola', key: r.id }); await ok({ do: 'live' });
});
test('every list on the desk: add, change and delete, using the forms as they are drawn', async () => {
  const un = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  // Finds a form on the desk, fills in what's already in its boxes, then types over some of them.
  const fill = async (action, id, o = {}) => { const h = await text('/admin', cookie), f = [...h.matchAll(/<form[^>]*action="([^"]+)"[^>]*>([\s\S]*?)<\/form>/g)].find(m => m[1] === '/admin/' + action && (/name="id" value="([^"]*)"/.exec(m[2])?.[1] || '') === String(id || '')); assert.ok(f, `${action} ${id}`); const v = {};
    for (const m of f[2].matchAll(/<input name="(\w+)"[^>]*? value="([^"]*)"|<input type="hidden" name="(\w+)" value="([^"]*)"|<textarea name="(\w+)"[^>]*>([^<]*)|<select name="(\w+)">([\s\S]*?)<\/select>/g)) v[m[1] || m[3] || m[5] || m[7]] = un(m[7] ? (/<option selected>([^<]*)/.exec(m[8]) || /<option>([^<]*)/.exec(m[8]))[1] : m[2] ?? m[4] ?? m[6]);
    for (const k of Object.keys(o)) assert.ok(k in v, `${action} has no box named ${k}`); const r = await post('/admin/' + action, { ...v, ...o }); assert.equal(r.status, 303); return r.headers.get('location'); };
  const lists = [['event', "event", 'title', { title: 'Tea & "talk"', day: '2031-02-05', start: '10:00', finish: '11:00', place: 'Hall', body: 'Bring <one>', link: 'https://example.org/a' }, { title: 'Later tea', start: '12:30' }, '/events'], ['update', "item WHERE kind='update'", 'title', { title: 'News & more', body: 'It happened.', url: '' }, { title: 'Newer news' }, '/events'], ['media', "item WHERE kind='media'", 'title', { title: 'A "talk"', url: 'https://youtu.be/abcdefghijk', kind: 'Listen' }, { title: 'A longer talk' }, '/events'], ['video', "item WHERE kind='video'", 'title', { title: 'Same clip', url: 'https://www.youtube.com/watch?v=abcdefghijk' }, { title: 'Same clip, new name' }, '/watch'], ['member', 'member', 'name', { name: 'Ann "A" Lee' }, { name: 'Ann Lee' }], ['room', 'room', 'title', { title: 'Group & call', starts: 'Tuesday', link: 'https://zoom.us/j/1' }, { title: 'New call' }]];
  for (const l of lists) D.run(`DELETE FROM ${l[1]}`); const ids = [];
  for (const [form, table, col, add, edit, page] of lists) {
    assert.match(await fill(form, '', add), /sent=|#/); const row = D.one(`SELECT * FROM ${table}`); assert.equal(row?.[col], add[col], form); ids.push(row.id); const loc = await fill(form, row.id, edit); assert.match(loc, /sent=saved/); assert.match(await text('/admin?sent=saved', cookie), /Saved\./);
    const now = D.all(`SELECT * FROM ${table}`); assert.equal(now.length, 1, form); assert.deepEqual({ ...now[0] }, { ...row, ...edit }, form + ' keeps every box she left alone'); if (page) assert.ok((await text(page)).includes(edit[col]), form);
  }
  await fill('member/active', ids[4]); assert.equal(D.one('SELECT active FROM member').active, 0); await fill('room/open', ids[5]); assert.equal(D.one('SELECT open FROM room').open, 1);
  for (const [form, o, note] of [['event', { title: 'x', day: '2031-02-30', start: '10:00' }, 'badevent'], ['update', { title: 'x', body: 'y', url: 'javascript:1' }, 'badupdate'], ['media', { title: 'x', url: 'http://a.example' }, 'badmedia'], ['video', { title: 'x', url: 'https://example.org' }, 'badvideo'], ['member', { name: ' ' }, 'missing'], ['room', { title: 'x', link: 'zoom' }, 'badlink']]) assert.match(await fill(form, '', o), new RegExp('sent=' + note));
  for (const [i, [form, table, , , , page]] of lists.entries()) { await fill(form + '/delete', ids[i]); assert.equal(D.all(`SELECT * FROM ${table}`).length, 0, form); if (page) assert.equal((await get(page, '')).status, 200); }
  D.run('DELETE FROM post'); await fill('question', '', { question: 'What’s for dinner?' }); const q = D.one('SELECT * FROM post WHERE pin=1').id; assert.match(await text('/heart-to-heart'), /What’s for dinner\?/); await fill('post/words', q, { title: 'What’s for lunch?' }); assert.match(await text('/heart-to-heart'), /What’s for lunch\?/);
  D.run("INSERT INTO post(topic,name,body) VALUES('Food','Guest','Soup & bread')"); const g = D.one("SELECT id FROM post WHERE name='Guest'").id; await fill('post/reply', g, { body: 'Sounds good' }); assert.equal(D.one('SELECT live FROM post WHERE id=?', g).live, 1); const a = D.one('SELECT id FROM post WHERE parent=?', g).id; await fill('post/words', a, { body: 'Sounds great' }); assert.match(await text('/heart-to-heart/' + g), /Sounds great/);
  await fill('post/live', g); assert.equal((await get('/heart-to-heart/' + g, '')).status, 404); await fill('post/delete', g); assert.equal(D.all('SELECT * FROM post WHERE id IN (?,?)', g, a).length, 0); await fill('question', '', { question: '' }); assert.equal(D.one('SELECT count(*) AS n FROM post WHERE pin=1').n, 0); await fill('post/delete', q);
});
