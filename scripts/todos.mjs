/**
 * Lists everything still waiting on the doctor / clinic:
 *   • TODO_ placeholders and empty fields in src/data/site.ts
 *   • draft copy blocks in site.ts
 *   • unconfirmed diagnostics
 *   • draft medical content in src/content
 *   • pending photos
 *   • launch gaps: expired announcement, empty blog, missing email / coordinates / Google Business Profile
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

const source = site.join('\n');
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const until = source.match(/announcementUntil: '([^']+)'/)?.[1];
const hasAnnouncement = /^\s*announcement: '/m.test(source);
const launch = [];
if (hasAnnouncement && until && until < today) launch.push(`Announcement expired on ${until}: update site.announcement`);
if (hasAnnouncement && !until) launch.push('Announcement has no end date: set site.announcementUntil');
if (!readdirSync('src/content/blog').some((f) => /^status: approved/m.test(readFileSync(`src/content/blog/${f}`, 'utf8')))) {
  launch.push('Blog is empty in production: hidden from menus and search until an article is approved');
}
if (/email: 'TODO_/.test(source)) launch.push('Clinic email is missing');
if (/lat: null|lng: null/.test(source)) launch.push('Map coordinates are missing (site.clinic.geo)');
if (/googleBusinessProfile: 'TODO_/.test(source)) launch.push('Google Business Profile URL is missing');

out('Launch gaps', launch);
out('TODO placeholders in site.ts', todos);
out('Empty fields (hidden until provided)', empties);
out('Draft copy needing approval', drafts);
out('Unconfirmed diagnostics (hidden in production)', unconfirmed);
out('Draft medical content (not published until status: approved)', content);
out('Placeholder photos', photos);
console.log('');
