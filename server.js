import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { extname, normalize, join } from 'node:path';
import * as D from './db.js';
import * as V from './pages.js';
import { VIDEOS } from './zone.js';
import * as T from './together.js';
import { rules, local } from './brain.js';
import * as AI from './ai.js';
import * as R from './rooms.js';
import * as E from './edits.js';
import { ROOMS_ON } from './studio.js';

const PORT = +process.env.PORT || 8030, HOST = process.env.HOST || '127.0.0.1';
const LIVE = process.env.PUBLIC_SITE === '1', PROXY = process.env.TRUST_PROXY === '1';
const PUB = new URL('./public/', import.meta.url).pathname;
const TYPES = { '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.pdf': 'application/pdf' };
// Rooms that may sit inside the page. Anything else (Zoom) opens in its own window.
const EMBED = /(^|\.)(daily\.co|whereby\.com)$|^meet\.jit\.si$/;
const HEAD = {
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: https://i.ytimg.com; style-src 'self' 'unsafe-inline'; frame-src https://www.youtube-nocookie.com https://*.daily.co https://*.whereby.com https://meet.jit.si; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin',
  ...(LIVE ? { 'Strict-Transport-Security': 'max-age=31536000' } : { 'X-Robots-Tag': 'noindex' }),
};
const REDIRECT = { '/about-us/': '/veola', '/about-us': '/veola', '/faqs/': '/coaching', '/faqs': '/coaching', '/services/': '/coaching', '/services': '/coaching', '/contact-us/': '/coaching', '/contact-us': '/coaching', '/index.html': '/' }; // the first site's addresses

const hits = new Map();
function limited(key, max, ms) { const now = Date.now(); if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k); let h = hits.get(key); if (!h || h.until < now) hits.set(key, h = { n: 0, until: now + ms }); return ++h.n > max; }
// Only wrong passwords count, so signing in and out all day never locks her out.
const spent = (key, max) => { const h = hits.get(key); return !!h && h.until > Date.now() && h.n >= max; };
const clip = (s, n) => String(s ?? '').replace(/\r/g, '').trim().slice(0, n);
export function httpsUrl(s) { try { const u = new URL(String(s).trim()); return u.protocol === 'https:' && !u.username ? u : null; } catch { return null; } }
export function videoId(u) { const h = u.hostname.replace(/^(www|m)\./, ''); const id = h === 'youtu.be' ? u.pathname.slice(1) : h === 'youtube.com' ? u.searchParams.get('v') || u.pathname.match(/^\/(?:live|shorts|embed)\/([^/]+)/)?.[1] : ''; return /^[\w-]{11}$/.test(id || '') ? id : null; }

async function bytes(req, max) {
  let n = 0; const c = [];
  for await (const b of req) { if ((n += b.length) > max) throw Object.assign(new Error('Too long'), { status: 413 }); c.push(b); }
  return Buffer.concat(c);
}
const form = async req => new URLSearchParams((await bytes(req, 20000)).toString('utf8'));
const hidden = () => { try { return JSON.parse(D.setting('videos-off') || '[]'); } catch { return []; } };
// The editor shows her pages in a frame on her own desk. Nobody else's site may frame them.
const FRAMED = { 'Content-Security-Policy': HEAD['Content-Security-Policy'].replace("frame-ancestors 'none'", "frame-ancestors 'self'") }, EDITOR = { 'Content-Security-Policy': HEAD['Content-Security-Policy'].replace('frame-src ', "frame-src 'self' ") };
const extra = () => D.all("SELECT * FROM item WHERE kind='video' ORDER BY id DESC").map(i => ({ id: i.ref, title: i.title, by: 'Added by Veola', topic: i.room })).filter(i => !VIDEOS.some(v => v.id === i.id));

const server = http.createServer(async (req, res) => {
  const send = (status, body, type = 'text/html; charset=utf-8', h = {}) => { res.writeHead(status, { ...HEAD, ...(edit ? FRAMED : {}), 'Content-Type': type, 'Cache-Control': 'no-store', ...h }); res.end(req.method === 'HEAD' ? undefined : body); };
  const go = (to, h = {}) => { res.writeHead(303, { ...HEAD, Location: to, ...h }); res.end(); };
  let edit = false;
  try {
    const url = new URL(req.url, 'http://x'), path = url.pathname, q = url.searchParams;
    const ip = (PROXY && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress;
    const token = /(?:^|; )yh=([\w-]+)/.exec(req.headers.cookie || '')?.[1], admin = D.validSession(token);
    const pass = /(?:^|; )yhm=([\w-]+)/.exec(req.headers.cookie || '')?.[1], member = D.memberOf(pass);
    edit = !!admin && req.method === 'GET' && q.has('edit') && !path.startsWith('/admin'); const SHOW = LIVE || edit;
    V.setVisitor({ preview: !SHOW, edit, member: edit ? (q.has('in') ? { name: 'their first name' } : undefined) : member, ai: AI.ON, still: /(?:^|; )still=1/.test(req.headers.cookie || '') });
    const mark = /(?:^|; )yhv=([\w-]{20,60})/.exec(req.headers.cookie || '')?.[1], me = T.scramble(mark);
    // A page she makes takes over its old address, so browsers are told not to remember where the old address used to go.
    const bare = path.replace(/\/$/, ''), taken = !!E.pageAt(E.site(edit), bare), to = taken ? bare !== path && bare + url.search : REDIRECT[path];
    if (to) { res.writeHead(301, { ...HEAD, Location: to, 'Cache-Control': 'no-store' }); return res.end(); }

    if (req.method === 'GET' || req.method === 'HEAD') {
      const said = q.get('sent') || '';
      if (!LIVE && path === '/demo') return send(200, V.demo());
      const off = E.site(false).shut.find(p => path === p || path.startsWith(p + '/')); if (off && !edit) return send(404, V.missing(SHOW));
      if (path === '/') { const b = T.board(''); return send(200, V.home(said, SHOW, { asks: b.asks, last: b.list[0], next: T.events().next[0], update: T.updates()[0], day: T.checkins(me) })); }
      if (path === '/events') return send(200, V.eventsPage(T.events(), T.media(), said, SHOW, T.updates()));
      const cal = /^\/events\/(\d+)\.ics$/.exec(path), ev = cal && T.event(+cal[1]); if (ev) return send(200, T.ics(ev), 'text/calendar; charset=utf-8', { 'Content-Disposition': `attachment; filename="event-${ev.id}.ics"` });
      const conv = /^\/heart-to-heart\/(\d+)$/.exec(path), th = conv && T.thread(+conv[1], me); if (th) return send(200, V.conversation(th, said, SHOW), undefined, { 'X-Robots-Tag': 'noindex' });
      if (path === '/watch/room' && ROOMS_ON) { if (limited('line' + ip, 120, 60e3)) return send(429, 'Slow down a little.', 'text/plain'); return R.listen(q.get('key') || '', res, HEAD) || send(410, 'That room has closed.', 'text/plain'); }
      if (path === '/take') return send(200, V.take(q.get('sheet'), SHOW));
      if (path === '/watch') return send(200, V.watch(extra(), SHOW, hidden()));
      if (path === '/emergency') return send(200, V.emergency(extra(), SHOW, hidden()));
      if (path === '/your-heart') return send(200, V.explained(SHOW));
      if (path === '/numbers') return send(200, V.numbers(SHOW));
      if (path === '/coaching') return send(200, V.coaching(said, SHOW));
      if (path === '/veola') return send(200, V.veola(said, SHOW));
      if (path === '/heart-to-heart') return send(200, V.talk(...(f => [T.board(me, f), f])({ start: q.get('start'), topic: V.TOPICS.includes(q.get('topic')) ? q.get('topic') : '', show: ['waiting','popular','new'].includes(q.get('show')) ? q.get('show') : '', q: clip(q.get('q'), 60) }), said, SHOW, T.checkins(me)));
      if (path === '/meet') return send(200, V.meet({ code: clip(q.get('code'), 6) }, SHOW));
      if (path === '/library') return send(200, V.library(SHOW));
      if (path === '/members') return send(200, V.members(said, SHOW));
      if (path === '/robots.txt') return send(200, LIVE ? 'User-agent: *\nDisallow: /admin\nSitemap: https://yourhealthyheartmatters.com/sitemap.xml\n' : 'User-agent: *\nDisallow: /\n', 'text/plain');
      if (path === '/sitemap.xml') return send(200, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...V.PATHS, ...E.site(false).pages.map(p => p.path)].filter(p => !E.shut(E.site(false), p)).map(p => `<url><loc>https://yourhealthyheartmatters.com${p}</loc></url>`).join('')}</urlset>`, 'application/xml');
      if (path === '/admin') {
        if (!admin) return send(200, V.login(''));
        return send(200, V.admin({ inbox: D.all('SELECT * FROM inbox ORDER BY done, id DESC LIMIT 200'), rooms: D.all('SELECT r.*, (SELECT count(*) FROM guest g WHERE g.room=r.id) AS guests, (SELECT group_concat(name, \', \') FROM guest g WHERE g.room=r.id) AS names FROM room r ORDER BY id DESC'), members: D.all('SELECT * FROM member ORDER BY id DESC'), posts: D.all('SELECT * FROM post ORDER BY live, id DESC LIMIT 200'), items: D.all("SELECT * FROM item WHERE kind='video' ORDER BY id DESC"), updates: T.updates(), media: T.media(), events: D.all('SELECT * FROM event ORDER BY day DESC'), subs: D.all('SELECT * FROM subscriber ORDER BY at DESC'), hidden: hidden(), question: D.setting('question') || '', origin: LIVE ? 'https://yourhealthyheartmatters.com' : `http://${req.headers.host}`, note: said }));
      }
      if (path === '/admin/newsletter.csv' && admin) return send(200, 'email,signed_up\n' + D.all('SELECT * FROM subscriber ORDER BY at').map(s => `${s.email},${s.at}`).join('\n') + '\n', 'text/csv', { 'Content-Disposition': 'attachment; filename="newsletter.csv"' });
      if (path === '/admin/edit') return admin ? send(200, V.editor(), undefined, EDITOR) : go('/admin');
      if (path === '/admin/site.json') return admin ? send(200, JSON.stringify(E.state(V.NAV, V.PRIME)), 'application/json') : send(401, '{"error":"Sign in again."}', 'application/json');
      const own = E.pageAt(E.site(edit), path); if (own) return send(200, V.made(own, SHOW));
      if (E.isMedia(path)) { const b = await readFile(`${E.MEDIA}/${path.slice(7)}`).catch(() => null); if (b) return send(200, b, TYPES[extname(path)], { 'Cache-Control': 'public, max-age=31536000, immutable' }); }
      const file = normalize(join(PUB, decodeURIComponent(path)));
      if (file.startsWith(PUB) && TYPES[extname(file)]) { const b = await readFile(file).catch(() => null); if (b) return send(200, b, TYPES[extname(file)], { 'Cache-Control': LIVE ? 'public, max-age=86400' : 'no-cache' }); }
      return send(404, V.missing(SHOW));
    }

    if (req.method !== 'POST') return send(405, 'Method not allowed', 'text/plain');
    // Only this site's own pages may post here.
    let from = ''; try { from = new URL(req.headers.origin).host; } catch { /* missing or "null" */ }
    if (from !== req.headers.host) return send(403, 'Please use the form on this site.', 'text/plain');
    if (path === '/admin/site' || path === '/admin/picture') {
      const json = (o, c = 200) => send(c, JSON.stringify(o), 'application/json'); if (!admin) return json({ error: 'You’ve been signed out, so that last change isn’t saved yet. Open your desk in a new tab and sign in. Then come back here and try again.' }, 401);
      if (path === '/admin/picture') { const src = E.keepPicture(await bytes(req, 8e6)); return src ? json({ src }) : json({ error: 'That file isn’t a picture this site can use. Try a JPG, PNG or WebP.' }, 400); }
      let op; try { op = JSON.parse((await bytes(req, 2e5)).toString('utf8')); } catch (e) { if (e.status) throw e; return json({ error: 'That didn’t come through. Try again.' }, 400); }
      const error = E.change(op, V.PATHS); return error ? json({ error }, 400) : json({ id: op.id, ...E.state(V.NAV, V.PRIME) });
    }
    const f = await form(req);

    if (path === '/admin/login') {
      if (spent('login' + ip, 8)) return send(429, V.login('Too many tries. Wait 15 minutes and try again.'));
      if (!D.checkPassword(clip(f.get('password'), 200))) return limited('login' + ip, 8, 15 * 60e3), send(401, V.login('That password didn’t match. Try again.'));
      return go('/admin', { 'Set-Cookie': `yh=${D.newSession()}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200${LIVE ? '; Secure' : ''}` });
    }
    if (path.startsWith('/admin/')) {
      if (!admin) return go('/admin');
      const id = +f.get('id') || 0, back = (n, h) => go(`/admin?sent=${n}#${h}`);
      switch (path) {
        case '/admin/logout': D.endSession(token); return go('/admin', { 'Set-Cookie': 'yh=; Path=/; Max-Age=0' });
        case '/admin/inbox/delete': D.run('DELETE FROM inbox WHERE id=?', id); return go('/admin#inbox');
        case '/admin/subscriber/delete': D.run('DELETE FROM subscriber WHERE email=?', clip(f.get('id'), 254)); return back('gone', 'emails');
        case '/admin/password': {
          const next = clip(f.get('password'), 200); if (spent('login' + ip, 8)) return back('badpassword', 'password');
          if (!D.checkPassword(clip(f.get('old'), 200))) { limited('login' + ip, 8, 15 * 60e3); return back('badpassword', 'password'); } if (next.length < 10 || next !== clip(f.get('again'), 200)) return back('badpassword', 'password');
          D.setPassword(next); await writeFile(`${D.dir}/ADMIN-PASSWORD.txt`, `Changed from the desk on ${T.today()}. The password isn’t written down here any more.\n`, { mode: 0o600 });
          return go('/admin?sent=password#password', { 'Set-Cookie': `yh=${D.newSession()}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200${LIVE ? '; Secure' : ''}` });
        }
        case '/admin/inbox': D.run('UPDATE inbox SET done=1-done WHERE id=?', id); return go('/admin#inbox');
        case '/admin/room': {
          const link = httpsUrl(f.get('link')), title = clip(f.get('title'), 90);
          if (!link || !title) return back('badlink', 'meetings');
          if (id) { D.run('UPDATE room SET title=?, starts=?, link=? WHERE id=?', title, clip(f.get('starts'), 60), link.href, id); return back('saved', 'meetings'); }
          D.run('INSERT INTO room(code,title,starts,link) VALUES(?,?,?,?)', D.newCode(), title, clip(f.get('starts'), 60), link.href); return back('room', 'meetings');
        }
        case '/admin/room/open': D.run('UPDATE room SET open=1-open WHERE id=?', id); return go('/admin#meetings');
        case '/admin/room/delete': D.run('DELETE FROM room WHERE id=?', id); return go('/admin#meetings');
        case '/admin/post/live': D.run('UPDATE post SET live=1-live WHERE id=?', id); return go('/admin#conversation');
        case '/admin/post/delete': D.run('DELETE FROM post WHERE id=?', id); return go('/admin#conversation');
        case '/admin/post/words': { const p = D.one('SELECT * FROM post WHERE id=? AND host=1', id), b = clip(f.get('body'), 1500), t = clip(f.get('title'), 120); if (p && (b || t)) D.run('UPDATE post SET body=?, title=? WHERE id=?', b, p.parent ? null : t || null, id); return back('saved', 'conversation'); }
        case '/admin/post/reply': { const p = D.one('SELECT * FROM post WHERE id=? AND parent IS NULL', id), b = clip(f.get('body'), 1500); if (p && b) { D.run('INSERT INTO post(parent,topic,name,body,host,live) VALUES(?,?,?,?,1,1)', id, p.topic, 'Veola', b); D.run('UPDATE post SET live=1 WHERE id=?', id); } return go('/admin#conversation'); }
        case '/admin/member': { const name = clip(f.get('name'), 60); if (!name) return back('missing', 'members'); if (id) { D.run('UPDATE member SET name=? WHERE id=?', name, id); return back('saved', 'members'); } D.run('INSERT INTO member(code,name) VALUES(?,?)', D.newCode(), name); return back('member', 'members'); }
        case '/admin/member/active': D.run('UPDATE member SET active=1-active WHERE id=?', id); return go('/admin#members');
        case '/admin/member/delete': D.run('DELETE FROM member WHERE id=?', id); return go('/admin#members');
        case '/admin/question': { const t = clip(f.get('question'), 200); if (t !== (D.setting('question') || '')) { D.setSetting('question', t); T.askAll(t); } return back('question', 'conversation'); }
        case '/admin/event': {
          const title = clip(f.get('title'), 90), day = clip(f.get('day'), 10), start = clip(f.get('start'), 5), finish = clip(f.get('finish'), 5), link = clip(f.get('link'), 1000), u = link && httpsUrl(link);
          if (!title || !T.isDay(day) || !T.isTime(start) || (finish && !T.isTime(finish)) || (link && !u)) return back('badevent', 'events');
          const row = [title, T.EVENT_KINDS.includes(f.get('kind')) ? f.get('kind') : T.EVENT_KINDS[0], day, start, finish, clip(f.get('place'), 120), clip(f.get('body'), 1500), u ? u.href : ''];
          if (id) { D.run('UPDATE event SET title=?, kind=?, day=?, start=?, finish=?, place=?, body=?, link=? WHERE id=?', ...row, id); return back('saved', 'events'); }
          D.run('INSERT INTO event(title,kind,day,start,finish,place,body,link) VALUES(?,?,?,?,?,?,?,?)', ...row); return back('event', 'events');
        }
        case '/admin/event/delete': D.run('DELETE FROM event WHERE id=?', id); return go('/admin#events');
        case '/admin/update': {
          const title = clip(f.get('title'), 100), body = clip(f.get('body'), 1500);
          const link = clip(f.get('url'), 1000), source = link && httpsUrl(link);
          if (!title || !body || (link && !source)) return back('badupdate', 'updates');
          if (id) { D.run("UPDATE item SET title=?, url=?, room=? WHERE kind='update' AND id=?", title, source ? source.href : '', body, id); return back('saved', 'updates'); }
          D.run("INSERT INTO item(kind,ref,title,url,room) VALUES('update',?,?,?,?)", T.today(), title, source ? source.href : '', body);
          return go('/admin#updates');
        }
        case '/admin/update/delete': D.run("DELETE FROM item WHERE kind='update' AND id=?", id); return go('/admin#updates');
        case '/admin/media': { const u = httpsUrl(f.get('url')), title = clip(f.get('title'), 90); if (!u || !title) return back('badmedia', 'media'); if (id) { D.run("UPDATE item SET ref=?, title=?, url=?, room=? WHERE kind='media' AND id=?", videoId(u) || '', title, u.href, T.MEDIA_KINDS.includes(f.get('kind')) ? f.get('kind') : 'Watch', id); return back('saved', 'media'); } D.run("INSERT INTO item(kind,ref,title,url,room) VALUES('media',?,?,?,?)", videoId(u) || '', title, u.href, T.MEDIA_KINDS.includes(f.get('kind')) ? f.get('kind') : 'Watch'); return back('media', 'media'); }
        case '/admin/media/delete': D.run("DELETE FROM item WHERE id=? AND kind='media'", id); return go('/admin#media');
        case '/admin/video': {
          const u = httpsUrl(f.get('url')), v = u && videoId(u), title = clip(f.get('title'), 90); if (!v || !title) return back('badvideo', 'videos');
          if (id) { D.run("UPDATE item SET ref=?, title=?, url=?, room=? WHERE kind='video' AND id=?", v, title, u.href, V.VTOPICS.includes(f.get('topic')) ? f.get('topic') : V.VTOPICS[0], id); return back('saved', 'videos'); }
          D.run("INSERT INTO item(kind,ref,title,url,room) SELECT 'video',?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM item WHERE kind='video' AND ref=?)", v, title, u.href, V.VTOPICS.includes(f.get('topic')) ? f.get('topic') : V.VTOPICS[0], v); return back('video', 'videos');
        }
        case '/admin/video/hide': { const v = clip(f.get('id'), 11), l = hidden(); if (VIDEOS.some(x => x.id === v)) D.setSetting('videos-off', JSON.stringify(l.includes(v) ? l.filter(x => x !== v) : [...l, v])); return go('/admin#builtin'); }
        case '/admin/video/delete': D.run("DELETE FROM item WHERE kind='video' AND id=?", id); return go('/admin#videos');
      }
      return send(404, V.missing(LIVE));
    }

    // Watch together. Everything here is passed along to the people in the room and then forgotten.
    if (path === '/watch/room' && ROOMS_ON) {
      const json = (o, s = 200) => send(s, JSON.stringify(o), 'application/json'), what = f.get('do'), key = clip(f.get('key'), 40), name = clip(f.get('name'), 24).replace(/\s+/g, ' ');
      if (what === 'open' || what === 'join') {
        if (!name) return json({ error: 'Add your first name so people know who you are.' }, 400);
        if (limited('room' + what + ip, what === 'open' ? 10 : 20, 10 * 60e3)) return json({ error: 'That’s a lot of tries. Wait ten minutes and try again.' }, 429);
        let list = []; try { list = JSON.parse(f.get('data') || '[]'); } catch { /* an empty pad */ }
        const o = what === 'open' ? R.open(name, list) : R.join(clip(f.get('code'), 12).toUpperCase().replace(/[^A-Z0-9]/g, ''), name); return json(o, o.error ? 404 : 200);
      }
      if (what === 'leave') { R.leave(key); return json({}); }
      if (!R.seated(key)) return json({ error: 'The room has closed. You can make a new one.' }, 410);
      if (limited('seat' + (what === 'pad' || what === 'state' ? 'm' : 's') + key, what === 'pad' || what === 'state' ? 90 : 30, 60e3)) return json({ error: 'Slow down a little, then try again.' }, 429);
      R.act(key, what, f.get('data')); return json({});
    }

    // The Ask tab. Emergencies and medicine questions are answered here and never sent anywhere.
    if (path === '/ask') {
      const q = clip(f.get('q'), 500), json = (o, s = 200) => send(s, JSON.stringify(o), 'application/json'); if (!q) return json({ title: 'Ask me something', say: ['Type a question, or pick one below.'], cards: [], from: [] });
      const safe = rules(q); if (safe) return json(safe);
      if (limited('ask' + ip, 40, 10 * 60e3)) return json({ title: 'Give me a minute', say: ['That’s a lot of questions at once. Try again in ten minutes, or call 314-774-2636.'], cards: [], from: [] }, 429);
      if (AI.ON) {
        const day = 'ai-' + new Date().toISOString().slice(0, 10), used = +D.setting(day) || 0;
        if (used < AI.DAILY) { D.setSetting(day, String(used + 1)); let past = []; try { past = JSON.parse(f.get('past') || '[]').filter(m => ['user', 'assistant'].includes(m?.role) && typeof m.text === 'string' && m.text).map(m => ({ role: m.role, text: m.text.slice(0, 800) })); while (past[0]?.role === 'assistant') past.shift(); } catch { past = []; } const a = await AI.ask(q, past).catch(e => { console.error('AI helper:', e.status || '', e.message); return null; }); if (a) return json(a); }
      }
      return json(local(q));
    }
    if (path === '/members/in' || path === '/members/try') {
      const bad = m => send(404, V.members('', LIVE, m)); let m;
      if (path === '/members/try') { if (LIVE) return send(404, V.missing(LIVE)); m = D.one("SELECT * FROM member WHERE name='Test member'"); if (!m) { D.run('INSERT INTO member(code,name) VALUES(?,?)', D.newCode(), 'Test member'); m = D.one("SELECT * FROM member WHERE name='Test member'"); } }
      else { if (limited('member' + ip, 12, 15 * 60e3)) return send(429, V.members('', LIVE, 'Too many tries. Wait 15 minutes, or call Veola.')); m = D.one('SELECT * FROM member WHERE code=?', clip(f.get('code'), 12).toUpperCase().replace(/[^A-Z0-9]/g, '')); if (!m) return bad('That code doesn’t match a member. Check it with Veola.'); }
      if (!m.active) return bad('That membership is paused. Call Veola and she can turn it back on.');
      return go('/members', { 'Set-Cookie': `yhm=${D.newPass(m.id)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000${LIVE ? '; Secure' : ''}` });
    }
    if (path === '/members/out') { D.endPass(pass); return go('/members', { 'Set-Cookie': 'yhm=; Path=/; Max-Age=0' }); }
    if (path === '/members/send') {
      if (!member) return send(403, 'Members only.', 'text/plain'); if (limited('send' + member.id, 10, 60 * 60e3)) return send(429, 'Please wait an hour.', 'text/plain');
      const body = clip(f.get('body'), 3000); if (!body) return go('/members?sent=missing#sent');
      D.run('INSERT INTO inbox(kind,name,contact,message) VALUES(?,?,?,?)', 'Readings from a member', member.name, `Member code ${member.code}`, body); return go('/members?sent=readings#sent');
    }

    if (path === '/meet') {
      if (limited('meet' + ip, 20, 10 * 60e3)) return send(429, V.meet({ error: 'Too many tries. Wait ten minutes, or call Veola.' }, LIVE));
      const code = clip(f.get('code'), 12).toUpperCase().replace(/[^A-Z0-9]/g, ''), name = clip(f.get('name'), 40);
      const room = D.one('SELECT * FROM room WHERE code=?', code);
      if (!room) return send(404, V.meet({ code, name, error: 'That code doesn’t match a meeting. Check it with whoever invited you.' }, LIVE));
      if (!name) return send(400, V.meet({ code, error: 'Add your name so people know who’s joining.' }, LIVE));
      if (!room.open) return send(200, V.meet({ code, name, room: { title: room.title, starts: room.starts }, waiting: true }, LIVE));
      if (!D.one('SELECT 1 FROM guest WHERE room=? AND name=?', room.id, name)) D.run('INSERT INTO guest(room,name) VALUES(?,?)', room.id, name);
      return send(200, V.meet({ code, name, room, embed: EMBED.test(new URL(room.link).hostname) }, LIVE));
    }

    const keep = () => { const t = mark || T.newVisitor(); return [T.scramble(t), { 'Set-Cookie': `yhv=${t}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000${LIVE ? '; Secure' : ''}` }]; };
    if (path === '/heart-to-heart/same' || path === '/heart-to-heart/flag') {
      const p = D.one('SELECT * FROM post WHERE id=? AND live=1', +f.get('id') || 0); if (!p) return go('/heart-to-heart'); const to = '/heart-to-heart/' + (p.parent || p.id), at = p.parent ? '#p' + p.id : '';
      if (limited('tap' + ip, 60, 60 * 60e3)) return send(429, V.missing(LIVE, 'That’s a lot of taps.', 'Please wait an hour.'));
      if (path.endsWith('same')) { const [who, h] = keep(); T.cheer(p.id, who); return go(to + at, h); }
      if (!D.one("SELECT 1 FROM inbox WHERE kind='A post to look at' AND contact=? AND done=0", 'Post ' + p.id)) D.run('INSERT INTO inbox(kind,name,contact,message) VALUES(?,?,?,?)', 'A post to look at', p.name, 'Post ' + p.id, [p.title, p.body].filter(Boolean).join('\n')); return go(to + '?sent=flag#sent');
    }
    if (path === '/today') {
      const mood = T.MOODS.find(m => m.id === f.get('mood')), json = f.get('js') === '1', to = f.get('from') === 'talk' ? '/heart-to-heart' : '/'; if (!mood) return go(to);
      if (limited('today' + ip, 30, 60 * 60e3)) return send(429, V.missing(LIVE, 'That’s a lot of taps.', 'Please wait an hour.')); const [who, h] = keep(); T.checkIn(mood.id, who);
      return json ? send(200, JSON.stringify(T.checkins(who)), 'application/json', h) : go(to + '#today', h);
    }
    if (path === '/events/coming') {
      const ev = T.event(+f.get('id') || 0), name = clip(f.get('name'), 60), contact = clip(f.get('contact'), 120); if (!ev) return go('/events'); if (f.get('website')) return go('/events?sent=coming#sent');
      if (limited('form' + ip, 12, 60 * 60e3)) return send(429, V.missing(LIVE, 'That’s a lot of messages.', 'Please wait an hour, or call 314-774-2636.')); if (!name || contact.length < 5) return go('/events?sent=missing#sent');
      D.run('INSERT INTO inbox(kind,name,contact,message) VALUES(?,?,?,?)', 'Coming to an event', name, contact, [`${ev.title}, ${T.longDay(ev.day)}`, `People: ${Math.min(99, Math.max(1, parseInt(f.get('many')) || 1))}`, clip(f.get('message'), 1500)].filter(Boolean).join('\n')); return go('/events?sent=coming#sent');
    }

    const back = { '/contact': '/veola', '/call': '/coaching', '/subscribe': '/veola', '/heart-to-heart': '/heart-to-heart' }[path];
    if (!back) return send(404, V.missing(LIVE));
    if (f.get('website')) return go(back + '?sent=ok#sent'); // a hidden box only robots fill in
    if (limited('form' + ip, 12, 60 * 60e3)) return send(429, V.missing(LIVE, 'That’s a lot of messages.', 'Please wait an hour, or call 314-774-2636.'));
    if (path === '/subscribe') {
      const e = clip(f.get('email'), 254).toLowerCase(); if (!/^[^\s@,"=+\-][^\s@,"]*@[^\s@,"]+\.[^\s@,"]+$/.test(e)) return go(back + '?sent=email#sent');
      D.run('INSERT OR IGNORE INTO subscriber(email) VALUES(?)', e); return go(back + '?sent=news#sent');
    }
    const name = clip(f.get('name'), 60);
    if (path === '/heart-to-heart') {
      const body = clip(f.get('body'), 1500), title = clip(f.get('title'), 120), parent = +f.get('parent') || null, to = parent ? '/heart-to-heart/' + parent : '/heart-to-heart';
      const top = parent && D.one('SELECT * FROM post WHERE id=? AND parent IS NULL AND live=1', parent); if (parent && !top) return go('/heart-to-heart'); if (!name || !body) return go(to + '?sent=missing#sent');
      const [who, h] = keep(); D.run('INSERT INTO post(parent,topic,name,title,body,mine) VALUES(?,?,?,?,?,?)', parent, top ? top.topic : V.TOPICS.includes(f.get('topic')) ? f.get('topic') : V.TOPICS.at(-1), name, parent ? null : title || null, body, who); return go(`${to}?sent=${T.urgent(title + ' ' + body) ? 'alarm' : 'post'}#sent`, h);
    }
    const contact = clip(f.get('contact'), 120); if (!name || contact.length < 5) return go(back + '?sent=missing#sent');
    const picks = f.getAll('pick').slice(0, 6).map(p => clip(p, 60)).filter(Boolean).join(', ');
    D.run('INSERT INTO inbox(kind,name,contact,message) VALUES(?,?,?,?)', { '/contact': 'Message', '/call': 'Free coaching call' }[path], name, contact, [picks, clip(f.get('message'), 1500)].filter(Boolean).join('\n'));
    return go(back + '?sent=ok#sent');
  } catch (e) {
    if (!e.status && !(e instanceof URIError)) console.error(e);
    if (!res.headersSent) send(e.status || (e instanceof URIError ? 400 : 500), 'Something went wrong. Please go back and try again.', 'text/plain');
  }
});
server.requestTimeout = 15000;
server.listen(PORT, HOST, () => console.log(`Your Healthy Heart Matters: http://localhost:${server.address().port}`));
export { server };
