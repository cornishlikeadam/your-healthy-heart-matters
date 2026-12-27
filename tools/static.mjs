// Builds the GitHub Pages preview: every page the Node site serves, as plain files.
// The live site keeps the desk, messages, meetings and database. This copy keeps the pages,
// the reading, the video pad, the take-home sheets, the logs and the free Ask helper.
import { mkdtempSync, mkdirSync, cpSync, writeFileSync, readFileSync, readdirSync, statSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = join(ROOT, 'dist');
const DATA = mkdtempSync(join(tmpdir(), 'heart-static-'));
Object.assign(process.env, {
  DATA_DIR: DATA, ADMIN_PASSWORD: 'static-preview-only', PUBLIC_SITE: '1', AI_LIVE: '0',
  PORT: '18055', HOST: '127.0.0.1', WATCH_ROOMS: '1',
});

const { server } = await import('../server.js');
const base = `http://127.0.0.1:${server.address()?.port || 18055}`;
const get = async p => { const r = await fetch(base + p); if (r.status !== 200) throw new Error(`${p} answered ${r.status}`); return r.text(); };

// Every address the running site answers, and where it goes in the preview.
const PAGES = ['/', '/events', '/heart-to-heart', '/take', '/watch', '/emergency', '/your-heart', '/numbers', '/coaching', '/veola', '/meet', '/library', '/members', '/admin'];

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const depthOf = p => p.split('/').filter(Boolean).length;

// Absolute links and files become relative ones, so the site works under any Pages address.
function rewrite(html, depth) {
  const pre = '../'.repeat(depth);
  return html
    .replace(/((?:href|src|action|poster|srcset)=")\/(?!\/)/g, (m, a) => a + pre)
    .replace(/((?:href|src|action|poster)=")\/"/g, (m, a) => a + (pre || './'))
    .replace(/url\(\/(?!\/)/g, `url(${pre}`);
}

const notPreview = `
<section class="door" style="padding-block:6vh"><div><h1>This is the preview copy</h1><p class="lede">Everything here is the real site, except the desk, messages, meetings and watch rooms. Those need the live site on Veola’s own computer or host.</p><p>To reach Veola, call <a href="tel:+13147742636">314-774-2636</a> or write <a href="mailto:amen_a@sbcglobal.net">amen_a@sbcglobal.net</a>.</p><p><a class="go" href="../../">Go to the front page</a></p></div></section>`;

if (!statSync(OUT, { throwIfNoEntry: false })) mkdirSync(OUT);
else rmSync(OUT, { recursive: true, force: true }) || mkdirSync(OUT);

const built = [];
for (const p of PAGES) {
  const depth = depthOf(p);
  let html = await get(p);
  if (p === '/admin') html = html.replace('</main>', notPreview + '</main>');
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

// 404
{
  const r = await fetch(base + '/no-such-page');
  if (r.status !== 404) throw new Error(`The 404 page answered ${r.status}`);
  const html = rewrite(await r.text(), 0).replace('</body>', '<script src="preview.js"></script></body>');
  writeFileSync(join(OUT, '404.html'), html);
}

// Files: the public folder, plus the free helper's own modules so Ask works without a server.
cpSync(join(ROOT, 'public'), OUT, { recursive: true });
for (const f of ['brain.js', 'kb.js', 'content.js']) cpSync(join(ROOT, f), join(OUT, f));

// CSS files sit at the site root, so their absolute font and image addresses just lose the slash.
for (const f of readdirSync(OUT).filter(x => x.endsWith('.css'))) writeFileSync(join(OUT, f), readFileSync(join(OUT, f), 'utf8').replace(/url\(\/(?!\/)/g, 'url('));

// Two links a script builds by hand need the site's own root in front of them.
for (const [f, from, to] of [
  ['dock.js', "location.href = '/meet?code='", "location.href = (window.__PREVIEW_ROOT || '') + '/meet/?code='"],
  ['take.js', "history.replaceState(null, '', '/take?sheet='", "history.replaceState(null, '', (window.__PREVIEW_ROOT || '') + '/take/?sheet='"],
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

server.close();
rmSync(DATA, { recursive: true, force: true });
console.log(`Built ${built.length} pages into dist/:\n  ` + built.join('\n  '));
