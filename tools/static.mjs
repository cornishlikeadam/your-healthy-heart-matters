// Builds the GitHub Pages preview: every page the Node site serves, as plain files.
// The live site keeps the desk, messages, meetings and database. This copy keeps the pages,
// the reading, the video pad, the take-home sheets, the logs and the free Ask helper.
// What Veola put live from her desk comes along: her edits, her pages, her pictures, events, news,
// media and videos. Nobody's messages, names, codes, emails or posts are ever read.
import { existsSync, mkdtempSync, mkdirSync, cpSync, writeFileSync, readFileSync, readdirSync, renameSync, chmodSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
// Her public changes. SOURCE_DATA lets a test point somewhere else. A wrong folder stops here, or her edits would quietly go missing.
const FROM = process.env.SOURCE_DATA || join(ROOT, 'data');
if (process.env.SOURCE_DATA && !existsSync(join(FROM, 'site.db'))) throw new Error(`No site.db in ${FROM}`);
// Everything is made in OUT, a folder beside dist/. It only becomes dist/ when every page is done, so a build that stops halfway leaves the old dist/ alone.
const DIST = join(ROOT, 'dist'), OUT = mkdtempSync(join(ROOT, 'dist-new-')), OLD = OUT + '-old';
const DATA = mkdtempSync(join(tmpdir(), 'heart-static-'));
process.on('exit', () => { if (existsSync(OLD) && !existsSync(DIST)) renameSync(OLD, DIST); for (const d of [DATA, OUT, OLD]) rmSync(d, { recursive: true, force: true }); }); // also when a build fails
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(1));
// Any free port will do, so a build never bumps into another one.
const PORT = await new Promise((yes, no) => { const s = createServer().once('error', no).listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => yes(port)); }); });
Object.assign(process.env, {
  DATA_DIR: DATA, ADMIN_PASSWORD: 'static-preview-only', PUBLIC_SITE: '1', AI_LIVE: '0',
  PORT: String(PORT), HOST: '127.0.0.1', WATCH_ROOMS: '1',
});

// Her public changes go into the empty copy first.
const D = await import('../db.js');
const source = existsSync(join(FROM, 'site.db')) ? new DatabaseSync(join(FROM, 'site.db'), { readOnly: true }) : null;
source?.exec('PRAGMA busy_timeout=5000'); // the desk may be saving right now, so wait a moment for it
const has = t => !!source?.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t);
if (has('setting')) for (const k of ['site-live', 'videos-off']) { const v = source.prepare('SELECT value FROM setting WHERE key=?').get(k)?.value; if (v) D.setSetting(k, v); }
if (existsSync(join(FROM, 'media'))) cpSync(join(FROM, 'media'), join(DATA, 'media'), { recursive: true });

const { server } = await import('../server.js');
const E = await import('../edits.js');
if (has('item')) for (const i of source.prepare("SELECT * FROM item WHERE kind IN ('video','media','update') ORDER BY id").all()) D.run('INSERT INTO item(id,kind,ref,title,url,room) VALUES(?,?,?,?,?,?)', i.id, i.kind, i.ref, i.title, i.url, i.room);
if (has('event')) for (const e of source.prepare('SELECT * FROM event ORDER BY id').all()) D.run('INSERT INTO event(id,title,kind,day,start,finish,place,body,link) VALUES(?,?,?,?,?,?,?,?,?)', e.id, e.title, e.kind, e.day, e.start, e.finish, e.place, e.body, e.link);
source?.close();
const base = `http://127.0.0.1:${server.address()?.port || PORT}`;
const get = async p => { const r = await fetch(base + p); if (r.status !== 200) throw new Error(`${p} answered ${r.status}`); return r.text(); };

// Every address the running site answers, and where it goes in the preview.
const PAGES = ['/', '/events', '/heart-to-heart', '/take', '/watch', '/emergency', '/your-heart', '/numbers', '/coaching', '/veola', '/meet', '/library', '/members', '/admin']
  .filter(p => !E.site(false).shut.some(s => p === s || p.startsWith(s + '/')))
  .concat(E.site(false).pages.map(p => p.path).filter(p => !E.shut(E.site(false), p)));

const depthOf = p => p.split('/').filter(Boolean).length;

// Absolute links and files become relative ones, so the site works under any Pages address.
function rewrite(html, depth) {
  const pre = '../'.repeat(depth);
  return html
    .replace(/((?:href|src|action|poster|srcset)=")\/(?!\/)/g, (m, a) => a + pre)
    .replace(/((?:href|src|action|poster)=")\/"/g, (m, a) => a + (pre || './'))
    .replace(/url\(\/(?!\/)/g, `url(${pre}`);
}

// This copy has no server behind it, so a password box here could never work. Say so instead.
const SIGNIN = /<section class="door">[\s\S]*?<\/section>/;
const notPreview = `<section class="door"><div><h1>Veola’s desk</h1></div><div><p class="lede">The desk isn’t on this copy of the site.</p><p>It opens on the computer that runs the site.</p><p>To reach Veola, call <a href="tel:+13147742636">314-774-2636</a> or write <a href="mailto:amen_a@sbcglobal.net">amen_a@sbcglobal.net</a>.</p><p><a class="go" href="/">Go to the front page</a></p></div></section>`;

const built = [];
for (const p of PAGES) {
  const depth = depthOf(p);
  let html = await get(p);
  if (p === '/admin') { if (!SIGNIN.test(html)) throw new Error('The sign-in form moved; the copy must not show it.'); html = html.replace(SIGNIN, () => notPreview); if (/type="password"/.test(html)) throw new Error('The copy must not ask for a password.'); }
  html = rewrite(html, depth);
  // The preview script runs before the page's modules, so it can stand in for the server.
  html = html.replace('</body>', `<script src="${'../'.repeat(depth)}preview.js"></script></body>`);
  const dir = p === '/' ? OUT : join(OUT, ...p.split('/').filter(Boolean));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
  built.push(p === '/' ? '/' : p + '/');
}

// The practice community page, drawn directly: with the site public, the server stops offering it.
const V = await import('../pages.js');
{
  const html = rewrite(V.demo(), 1).replace('</body>', '<script src="../preview.js"></script></body>');
  mkdirSync(join(OUT, 'demo'), { recursive: true });
  writeFileSync(join(OUT, 'demo/index.html'), html);
  built.push('/demo/');
}

// 404. A wrong address can be any number of folders deep, so this page is told where the site starts: the domain, or its folder on github.io.
{
  const top = `<base href="/"><script>if (location.pathname.startsWith('/your-healthy-heart-matters/')) document.querySelector('base').href = '/your-healthy-heart-matters/'</script>`;
  const r = await fetch(base + '/no-such-page');
  if (r.status !== 404) throw new Error(`The 404 page answered ${r.status}`);
  const html = rewrite(await r.text(), 0).replace('<head>', () => '<head>' + top).replace('</body>', '<script src="preview.js"></script></body>');
  writeFileSync(join(OUT, '404.html'), html);
}

// The old web host sent every visitor from "/" to this address, and browsers remember that. This page clears the memory, then opens the front page.
mkdirSync(join(OUT, 'cgi-sys/defaultwebpage.cgi'), { recursive: true });
writeFileSync(join(OUT, 'cgi-sys/defaultwebpage.cgi/index.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Your Healthy Heart Matters</title><p><a href="../../index.html">Go to the front page</a></p><script>
const home = new URL('../../', location.href.replace(/\\/?(?:index\\.html)?(?:[?#].*)?$/, '/')).href;
let tried; try { tried = sessionStorage.getItem('old-home'); sessionStorage.setItem('old-home', '1'); } catch { tried = 1; }
tried ? location.replace(home + 'index.html') : fetch(home, { cache: 'reload' }).then(() => location.replace(home), () => location.replace(home + 'index.html'));
</script></html>`);

// Files: the public folder, plus the free helper's own modules so Ask works without a server.
cpSync(join(ROOT, 'public'), OUT, { recursive: true });
for (const f of ['brain.js', 'kb.js', 'content.js']) cpSync(join(ROOT, f), join(OUT, f));

// A page she turned off takes its own files with it, like the take-home PDFs.
for (const s of E.site(false).shut) rmSync(join(OUT, s), { recursive: true, force: true });

// The editor needs the desk, so it stays out of this copy. Her pictures come only if a live page uses them.
for (const f of ['edit.js', 'edit.css', 'edit-view.css']) rmSync(join(OUT, f), { force: true });
const used = new Set(JSON.stringify(E.site(false)).match(/\/media\/[0-9a-f]{20}\.(?:jpg|png|webp)/g));
for (const src of used) { if (!existsSync(join(DATA, src))) throw new Error(`A live page uses ${src}, but that picture is missing.`); mkdirSync(join(OUT, 'media'), { recursive: true }); cpSync(join(DATA, src), join(OUT, src)); }
if (built.includes('/events/')) for (const e of D.all('SELECT id FROM event')) writeFileSync(join(OUT, `events/${e.id}.ics`), await get(`/events/${e.id}.ics`));

// CSS files sit at the site root, so their absolute font and image addresses just lose the slash.
for (const f of readdirSync(OUT).filter(x => x.endsWith('.css'))) writeFileSync(join(OUT, f), readFileSync(join(OUT, f), 'utf8').replace(/url\(\/(?!\/)/g, 'url('));

// Three links a script builds by hand need the site's own root in front of them.
for (const [f, from, to] of [
  ['dock.js', "location.href = '/meet?code='", "location.href = (window.__PREVIEW_ROOT || '') + '/meet/?code='"],
  ['take.js', "history.replaceState(null, '', '/take?sheet='", "history.replaceState(null, '', (window.__PREVIEW_ROOT || '') + '/take/?sheet='"],
  ['zone.js', "new URL('/watch', location.origin)", "new URL((window.__PREVIEW_ROOT || '') + '/watch/', location.origin)"],
]) {
  const file = join(OUT, f), text = readFileSync(file, 'utf8');
  if (!text.includes(from)) throw new Error(`Expected to find in ${f}: ${from}`);
  writeFileSync(file, text.replace(from, to));
}

writeFileSync(join(OUT, 'preview.js'), readFileSync(join(ROOT, 'tools/preview.js'), 'utf8'));
writeFileSync(join(OUT, 'robots.txt'), 'User-agent: *\nAllow: /\n');
writeFileSync(join(OUT, '.nojekyll'), '');
// The custom domain the preview is served from (GoDaddy DNS points here; see docs/DOMAIN.md).
writeFileSync(join(OUT, 'CNAME'), 'yourhealthyheartmatters.com\n');

// Done, so the new copy takes the old one's place.
server.close();
chmodSync(OUT, 0o755);
if (existsSync(DIST)) renameSync(DIST, OLD);
renameSync(OUT, DIST);
console.log(`Built ${built.length} pages into dist/:\n  ` + built.join('\n  '));
