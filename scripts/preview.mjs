/**
 * Serves the production build locally the way Vercel does, because the Vercel
 * adapter does not support `astro preview`:
 *   • static files from dist/client
 *   • redirects, rewrites and headers from vercel.json (so the CSP is testable)
 *   • /api/book and /_image through the built serverless function
 * Usage: npm run preview [-- --port 4321]
 */
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';
import { brotliCompressSync, constants } from 'node:zlib';

const portArg = process.argv.indexOf('--port');
const port = Number(portArg > 0 ? process.argv[portArg + 1] : (process.env.PORT ?? 4321));
const ROOT = 'dist/client';
if (!existsSync(ROOT)) {
  console.error('dist/client not found. Run `npm run build` first.');
  process.exit(1);
}

const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};

/** The subset of path-to-regexp used in vercel.json: `:name`, `:name(regex)` and bare `(regex)`. */
function compile(source) {
  const names = [];
  const pattern = source.replace(/:(\w+)(\([^)]*\))?|\([^)]*\)|\./g, (m, name, group) => {
    if (m === '.') return '\.';
    names.push(name ?? String(names.length));
    return name ? (group ?? '([^/]+)') : m;
  });
  const re = new RegExp(`^${pattern}$`);
  return (path) => {
    const m = re.exec(path);
    return m && Object.fromEntries(names.map((n, i) => [n, m[i + 1]]));
  };
}
const rules = (list = []) => list.map((r) => ({ ...r, match: compile(r.source) }));
const redirects = rules(config.redirects);
const rewrites = rules(config.rewrites);
const headers = rules(config.headers);
const fill = (target, params) => target.replace(/:(\w+)/g, (m, n) => params[n] ?? m);
const hostOk = (rule, host) => (rule.has ?? []).every((h) => h.type === 'host' && h.value === host);

function findFile(path) {
  const safe = normalize(decodeURIComponent(path)).replace(/^(\.\.[\/])+/, '');
  return [join(ROOT, safe), join(ROOT, `${safe}.html`), join(ROOT, safe, 'index.html')].find((f) => existsSync(f) && statSync(f).isFile());
}

let handler;
async function callFunction(req, url) {
  handler ??= (await import(pathToFileURL(join(process.cwd(), '.vercel/output/_functions/entry.mjs')).href)).default;
  const hasBody = !['GET', 'HEAD'].includes(req.method);
  return handler.fetch(
    new Request(url, {
      method: req.method,
      headers: { ...req.headers, 'x-forwarded-for': req.socket.remoteAddress },
      ...(hasBody ? { body: req, duplex: 'half' } : {}),
    }),
  );
}

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname;
  for (const h of headers) if (h.match(path)) for (const { key, value } of h.headers) res.setHeader(key, value);

  if (path !== '/' && path.endsWith('/')) return res.writeHead(308, { Location: path.slice(0, -1) + url.search }).end();
  for (const r of redirects) {
    const params = r.match(path);
    if (params && hostOk(r, url.hostname)) return res.writeHead(r.permanent ? 308 : 307, { Location: fill(r.destination, params) }).end();
  }

  try {
    if (path === '/_image' || path.startsWith('/api/')) {
      const out = await callFunction(req, url);
      out.headers.forEach((v, k) => res.setHeader(k, v));
      return res.writeHead(out.status).end(Buffer.from(await out.arrayBuffer()));
    }
    let file = findFile(path);
    if (!file) {
      const rule = rewrites.find((r) => r.match(path));
      if (rule) file = findFile(fill(rule.destination, rule.match(path)));
    }
    const status = file ? 200 : 404;
    file ??= join(ROOT, '404.html');
    let body = readFileSync(file);
    const type = res.getHeader('Content-Type') ?? TYPES[extname(file)] ?? 'application/octet-stream';
    res.setHeader('Content-Type', type);
    if (path.startsWith('/_astro/')) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    if (/text|json|xml|svg/.test(type) && /\bbr\b/.test(req.headers['accept-encoding'] ?? '')) {
      body = brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } });
      res.setHeader('Content-Encoding', 'br');
    }
    res.writeHead(status).end(body);
  } catch (err) {
    console.error(err);
    res.writeHead(500).end('Preview server error');
  }
}).listen(port, () => console.log(`Production preview: http://localhost:${port}/`));
