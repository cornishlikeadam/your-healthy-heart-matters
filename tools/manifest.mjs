// Writes docs/ai101/manifest.json: the logical map, every file's hash, and what still needs a person.
// Run it after changing any file in the set: node tools/manifest.mjs
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const rel = p => relative(ROOT, p);
const LOGICAL = {
  '00-start-here.md': 'The goal, the rules, and where the AI 101 originals live',
  '01-how-it-is-built.md': 'The files and how a page is made',
  '02-how-it-goes-public.md': 'How the program becomes plain files on GitHub Pages',
  '03-where-the-data-goes.md': 'The three places information can go',
  '04-teaching-veola.md': 'The six lessons',
  '05-the-rust-question.md': 'The honest answer about rewriting in Rust',
  'decision-note.md': 'Decisions made, by whom, and why',
  'ai-use-log.md': 'Running disclosure of AI help',
  'disclosure.md': 'What is public, what is not, who to ask',
  'glossary.md': 'Every hard word in one sentence',
  'process-map.canvas': 'The same steps as a picture (Obsidian)',
  'course-for-veola.html': 'The course for Veola, with the data map',
};

const set = [join(ROOT, 'docs/ai101'), join(ROOT, 'docs/course-for-veola.html')];
const files = [];
const walk = p => { const s = statSync(p); if (s.isDirectory()) for (const f of readdirSync(p).sort()) walk(join(p, f)); else if (!p.endsWith('manifest.json')) files.push(p); };
set.forEach(walk);

const manifest = {
  generated_at: new Date().toISOString(),
  project: 'Your Healthy Heart Matters',
  status: 'human_completion_required',
  logical_file_map: Object.fromEntries(Object.entries(LOGICAL).map(([k, v]) => [k, { file: k === 'course-for-veola.html' ? '../course-for-veola.html' : k, what: v }])),
  human_pending: ['Veola reads the course', 'Veola answers docs/FOR-VEOLA.md', 'KJ decides on the Rust question', 'A nurse reads every Emergency Zone step'],
  files: files.map(p => ({ path: rel(p), bytes: statSync(p).size, sha256: createHash('sha256').update(readFileSync(p)).digest('hex') })),
};
writeFileSync(join(ROOT, 'docs/ai101/manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Wrote docs/ai101/manifest.json with ${manifest.files.length} files.`);
