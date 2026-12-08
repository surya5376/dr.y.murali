/**
 * Checks the production build in dist/client and exits with an error if
 * anything is wrong. Run after `npm run build` (not on a review build).
 * Usage: npm run verify [-- <dir>]
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';

const ROOT = process.argv[2] ?? 'dist/client';
const ORIGIN = 'https://urlungdoctor.in';
const TITLE_MAX = 60;
const DESCRIPTION = [120, 165];

if (!existsSync(join(ROOT, 'index.html'))) {
  console.error(`${ROOT}/index.html not found. Run \`npm run build\` first.`);
  process.exit(1);
}

const problems = [];
const fail = (where, what) => problems.push(`${where}: ${what}`);
const read = (file) => readFileSync(join(ROOT, file), 'utf8');
const isFile = (file) => existsSync(join(ROOT, file)) && statSync(join(ROOT, file)).isFile();
const decode = (s) =>
  s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)')`));
  return m && decode(m[1] ?? m[2]);
};
/** File that serves a URL path, or undefined. */
const fileFor = (path) => {
  const p = decodeURIComponent(path).replace(/^\/|\/$/g, '');
  return [p || 'index.html', `${p}.html`, `${p}/index.html`].find(isFile);
};

const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
const csp = vercel.headers.flatMap((h) => h.headers).find((h) => h.key === 'Content-Security-Policy')?.value ?? '';
const scriptSrc = csp.match(/script-src ([^;]*)/)?.[1] ?? '';

// ── Required files ────────────────────────────────────────────────────────────
for (const file of ['robots.txt', 'sitemap-index.xml', 'sitemap-0.xml', 'llms.txt', 'manifest.json', 'og/home.png']) {
  if (!isFile(file)) fail(file, 'missing');
}
for (const r of vercel.rewrites ?? []) if (!fileFor(r.destination)) fail('vercel.json', `rewrite ${r.source} points to missing ${r.destination}`);
if (isFile('llms.txt') && read('llms.txt').includes('TODO_')) fail('llms.txt', 'contains a TODO_ placeholder');
if (isFile('robots.txt') && !read('robots.txt').includes(`Sitemap: ${ORIGIN}/sitemap-index.xml`)) fail('robots.txt', 'does not point to the sitemap (is this a review build?)');
if (isFile('manifest.json')) {
  for (const icon of JSON.parse(read('manifest.json')).icons) if (!isFile(icon.src)) fail('manifest.json', `missing icon ${icon.src}`);
}

// ── Pages ─────────────────────────────────────────────────────────────────────
const pages = readdirSync(ROOT, { recursive: true })
  .map((f) => String(f).split(sep).join('/'))
  .filter((f) => f.endsWith('.html'))
  .map((file) => {
    const html = read(file);
    return { file, html, path: `/${file.replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '')}`, ids: new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])) };
  });
const byFile = new Map(pages.map((p) => [p.file, p]));
const titles = new Map();
const indexable = new Set();

for (const { html, path } of pages) {
  const markup = html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  const body = markup.replace(/<script[\s\S]*?<\/script>/g, '');
  const metas = [...markup.matchAll(/<meta\s[^>]*>/g)].map((m) => m[0]);
  const meta = (key) => {
    const tag = metas.find((t) => attr(t, 'name') === key || attr(t, 'property') === key);
    return tag ? (attr(tag, 'content') ?? '') : '';
  };

  if (markup.includes('TODO_')) fail(path, 'contains a TODO_ placeholder');
  if (markup.includes('pending-chip')) fail(path, 'contains a "pending" chip');

  const h1 = [...body.matchAll(/<h1[\s>]/g)].length;
  if (h1 !== 1) fail(path, `has ${h1} <h1> elements`);
  for (const [, tag, content] of body.matchAll(/<(h[1-6]|dt|dd|td|th)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g)) {
    if (!content.replace(/<[^>]*>|&nbsp;|\s/g, '') && !/<img[^>]*\salt="[^"]+"/.test(content)) fail(path, `has an empty <${tag}>`);
  }

  const title = decode(markup.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  if (!title) fail(path, 'has no title');
  if (title.length > TITLE_MAX) fail(path, `title is ${title.length} characters (max ${TITLE_MAX})`);
  if (titles.has(title)) fail(path, `has the same title as ${titles.get(title)}`);
  titles.set(title, path);

  const description = meta('description');
  if (description.length < DESCRIPTION[0] || description.length > DESCRIPTION[1]) fail(path, `description is ${description.length} characters (${DESCRIPTION.join('–')})`);

  const canonicals = [...markup.matchAll(/<link\s[^>]*rel="canonical"[^>]*>/g)].map((m) => attr(m[0], 'href'));
  if (canonicals.length !== 1 || canonicals[0] !== `${ORIGIN}${path}`) fail(path, `bad canonical: ${canonicals.join(', ') || 'none'}`);
  if (meta('robots').startsWith('index')) indexable.add(canonicals[0]);

  const og = meta('og:image');
  if (!og.startsWith(`${ORIGIN}/`) || !isFile(og.slice(ORIGIN.length))) fail(path, `missing og:image file: ${og || 'none'}`);

  for (const [, attrs, code] of markup.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (attrs.includes('application/ld+json')) {
      try {
        const data = JSON.parse(code);
        if (data['@context'] !== 'https://schema.org' || !data['@graph'].every((n) => n['@type'])) fail(path, 'JSON-LD needs @context and an @type on every entry');
        for (const [, asset] of code.matchAll(/"https:\/\/urlungdoctor\.in(\/[^"]+\.(?:png|jpe?g|webp))"/g)) if (!isFile(asset)) fail(path, `JSON-LD image does not exist: ${asset}`);
      } catch (err) {
        fail(path, `invalid JSON-LD (${err.message})`);
      }
    } else if (code.trim()) {
      const hash = `'sha256-${createHash('sha256').update(code).digest('base64')}'`;
      if (!scriptSrc.includes(hash)) fail(path, `inline script blocked by the CSP; add ${hash} to script-src in vercel.json`);
    }
  }

  for (const [tag] of body.matchAll(/<(?:a|link|img|source|script|form)\s[^>]*>/g)) {
    const srcset = attr(tag, 'srcset')?.split(/,\s+/).map((s) => s.trim().split(/\s+/)[0]) ?? [];
    for (const link of [attr(tag, 'href'), attr(tag, 'src'), attr(tag, 'action'), ...srcset].filter((l) => l !== null && l !== undefined)) {
      if (link === '') fail(path, `has an empty link: ${tag.slice(0, 80)}`);
      const url = new URL(link, ORIGIN + path);
      if (url.origin !== ORIGIN || url.pathname.startsWith('/api/')) continue;
      const target = fileFor(url.pathname);
      if (!target) fail(path, `broken link ${link}`);
      else if (url.hash && byFile.has(target) && !byFile.get(target).ids.has(decodeURIComponent(url.hash.slice(1)))) fail(path, `link to missing section ${link}`);
    }
  }
}

// ── CSS: the minifier can fold animation-timeline into the shorthand, which browsers drop ──
for (const file of readdirSync(join(ROOT, '_astro')).filter((f) => f.endsWith('.css'))) {
  const broken = read(`_astro/${file}`).match(/[;{]animation:[^;}]*[ ,:](?:scroll|view)\([^;}]*/);
  if (broken) fail(file, `invalid scroll animation "${broken[0].slice(1)}"; use animation-* longhands`);
}

// ── Sitemap: exactly the indexable pages ──────────────────────────────────────
if (isFile('sitemap-0.xml')) {
  const listed = new Set([...read('sitemap-0.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
  for (const url of listed) {
    if (!url.startsWith(`${ORIGIN}/`) || !fileFor(url.slice(ORIGIN.length))) fail('sitemap', `${url} has no file`);
    else if (!indexable.has(url)) fail('sitemap', `${url} is noindex`);
  }
  for (const url of indexable) if (!listed.has(url)) fail('sitemap', `${url} is missing`);
}

if (problems.length) {
  console.error(`\n${problems.length} problem${problems.length > 1 ? 's' : ''} in ${ROOT}:`);
  for (const p of problems) console.error(`  ✗ ${p}`);
  process.exit(1);
}
console.log(`✓ ${pages.length} pages verified in ${ROOT}`);
