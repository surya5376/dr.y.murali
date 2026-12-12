/**
 * Lists everything still waiting on the doctor / clinic:
 *   • TODO_ placeholders and empty fields in src/data/site.ts
 *   • draft copy blocks in site.ts
 *   • unconfirmed diagnostics
 *   • draft medical content in src/content
 *   • pending photos
 * Usage: npm run todos
 */
import { readFileSync, readdirSync } from 'node:fs';

const site = readFileSync('src/data/site.ts', 'utf8').split('\n');
const out = (title, rows) => {
  console.log(`\n${title} (${rows.length})`);
  for (const r of rows) console.log(`  • ${r}`);
};

const todos = [];
const empties = [];
const drafts = [];
const unconfirmed = [];
const photos = [];
site.forEach((line, i) => {
  const n = `site.ts:${i + 1}`;
  for (const m of line.matchAll(/'(TODO_[A-Z0-9_]+)'/g)) todos.push(`${m[1]}  (${n})`);
  const empty = line.match(/^\s*(\w+): (null as|\[\] as)/);
  if (empty) empties.push(`${empty[1]} is empty  (${n})`);
  if (/^\s*draft: true/.test(line)) {
    const block = site.slice(0, i).reverse().find((l) => /^\s{2}\w+: \{/.test(l) || /^\s{4}\w+: \{/.test(l));
    drafts.push(`${block?.trim().replace(/: \{.*/, '') ?? '?'} copy  (${n})`);
  }
  if (/confirmed: false/.test(line)) {
    const name = site.slice(Math.max(0, i - 3), i).join(' ').match(/name: '([^']+)'/);
    unconfirmed.push(`${name?.[1] ?? '?'}  (${n})`);
  }
  const photo = line.match(/file: '([^']+)'.*pending: true/);
  if (photo) photos.push(`src/assets/photos/${photo[1]}  (${n})`);
});

const content = [];
for (const dir of ['conditions', 'blog']) {
  for (const f of readdirSync(`src/content/${dir}`)) {
    const src = readFileSync(`src/content/${dir}/${f}`, 'utf8');
    if (/^status: draft/m.test(src)) content.push(`src/content/${dir}/${f}`);
  }
}

out('TODO placeholders in site.ts', todos);
out('Empty fields (hidden until provided)', empties);
out('Draft copy needing approval', drafts);
out('Unconfirmed diagnostics (hidden in production)', unconfirmed);
out('Draft medical content (not published until status: approved)', content);
out('Placeholder photos', photos);
console.log('');
