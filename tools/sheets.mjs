/* Makes the blank take-home PDFs in public/take from the live page. Start the site first, then:
   node tools/sheets.mjs [http://localhost:8030]
   It uses the Google Chrome already on this Mac. Set CHROME to use another copy. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { SHEETS } from '../take.js';
const base = process.argv[2] || 'http://localhost:8030', chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', out = new URL('../public/take/', import.meta.url).pathname, home = mkdtempSync(tmpdir() + '/sheets-');
mkdirSync(out, { recursive: true });
for (const { id } of SHEETS) {
  execFileSync(chrome, ['--headless', '--disable-gpu', '--no-first-run', `--user-data-dir=${home}`, '--force-prefers-reduced-motion', '--virtual-time-budget=6000', '--no-pdf-header-footer', `--print-to-pdf=${out}${id}.pdf`, `${base}/take?sheet=${id}`], { stdio: 'ignore', timeout: 60000 });
  const pages = (readFileSync(`${out}${id}.pdf`, 'latin1').match(/\/Type\s*\/Page\b/g) || []).length; if (pages !== 1) process.exitCode = 1; // every sheet has to fit on one page
  console.log(`public/take/${id}.pdf ${pages === 1 ? 'one page' : `HAS ${pages} PAGES, FIX IT`}`);
}
rmSync(home, { recursive: true, force: true });
